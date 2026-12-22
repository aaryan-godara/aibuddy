package com.aibuddy.lms.media;

import java.io.IOException;
import java.io.RandomAccessFile;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

@Component
@Profile("media-worker")
class MediaWorker {
    private static final Logger LOG = LoggerFactory.getLogger(MediaWorker.class);
    private static final Pattern TRANSCODE_TIME = Pattern.compile("(?m)^out_time_us=(-?\\d+)\\r?\\n");
    private record Job(long id, String key, long size) {}

    private final JdbcClient db;
    private final TransactionTemplate tx;
    private final PrivateStorage storage;
    private final String scanner;
    private final String ffmpeg;
    private final String ffprobe;

    MediaWorker(JdbcClient db, TransactionTemplate tx, PrivateStorage storage,
                @Value("${ai-buddy.media.scanner:clamscan}") String scanner,
                @Value("${ai-buddy.media.ffmpeg:ffmpeg}") String ffmpeg,
                @Value("${ai-buddy.media.ffprobe:ffprobe}") String ffprobe) {
        this.db = db;
        this.tx = tx;
        this.storage = storage;
        this.scanner = scanner;
        this.ffmpeg = ffmpeg;
        this.ffprobe = ffprobe;
    }

    @Scheduled(fixedDelay = 2500)
    void processNext() {
        var job = tx.execute(status -> {
            db.sql("""
                    UPDATE media_uploads SET status='FAILED',failure_code='WORKER_TIMEOUT',finished_at=CURRENT_TIMESTAMP(6)
                    WHERE status='PROCESSING' AND started_at < TIMESTAMPADD(MINUTE,-90,CURRENT_TIMESTAMP(6))
                    """).update();
            var claimed = db.sql("""
                    SELECT id,source_key,byte_count FROM media_uploads WHERE status='QUEUED'
                    ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED
                    """).query((row, index) -> new Job(row.getLong(1), row.getString(2), row.getLong(3))).optional();
            claimed.ifPresent(item -> db.sql("""
                    UPDATE media_uploads SET status='PROCESSING',processing_percent=1,started_at=CURRENT_TIMESTAMP(6) WHERE id=?
                    """).param(item.id()).update());
            return claimed;
        });
        if (job != null) job.ifPresent(this::process);
    }

    private void process(Job job) {
        Path temp = null;
        String stage = "download";
        try {
            temp = Files.createTempDirectory("ai-buddy-media-");
            Path input = temp.resolve("input.mov");
            Path output = temp.resolve("playback.mp4");
            Path thumbnail = temp.resolve("poster.jpg");
            Path probeOutput = temp.resolve("duration.txt");
            Path transcodeProgress = temp.resolve("progress.txt");
            storage.download(job.key(), input, job.size());
            progress(job, 10);
            stage = "malware scan";
            // Stop the process before ClamAV's internal deadline can skip the rest of the file.
            run(List.of(scanner, "--no-summary", "--max-filesize=2000M", "--max-scansize=2000M",
                    "--max-scantime=900000", "--alert-exceeds-max=yes", "--", input.toString()), 840);
            progress(job, 20);
            stage = "conversion";
            double duration = duration(input, probeOutput);
            var transcode = List.of(ffmpeg, "-nostdin", "-hide_banner", "-loglevel", "error",
                    "-nostats", "-stats_period", "2", "-progress", transcodeProgress.toString(),
                    "-protocol_whitelist", "file,pipe",
                    "-f", "mov", "-i", input.toString(), "-map", "0:v:0", "-map", "0:a:0?", "-map_metadata", "-1",
                    "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-vf",
                    "scale=-2:min(720\\,max(2\\,trunc(ih/2)*2))",
                    "-c:a", "aac", "-movflags", "+faststart", "-fs", Long.toString(Lessons.MAX_SIZE),
                    output.toString());
            var process = new ProcessBuilder(transcode).redirectOutput(ProcessBuilder.Redirect.DISCARD)
                    .redirectError(ProcessBuilder.Redirect.DISCARD).start();
            try {
                long timeout = System.nanoTime() + TimeUnit.HOURS.toNanos(1);
                while (!process.waitFor(2, TimeUnit.SECONDS)) {
                    if (System.nanoTime() >= timeout) throw new IOException("Video conversion timed out.");
                    if (duration > 0 && Files.exists(transcodeProgress)) {
                        progress(job, transcodePercent(progressTail(transcodeProgress), duration));
                    }
                }
                if (process.exitValue() != 0) throw new IOException("Video conversion failed.");
            } finally {
                if (process.isAlive()) process.destroyForcibly();
            }
            long outputBytes = Files.size(output);
            if (outputBytes <= 0 || outputBytes >= Lessons.MAX_SIZE) throw new IOException("Invalid output size");
            progress(job, 92);
            stage = "thumbnail";
            run(List.of(ffmpeg, "-nostdin", "-hide_banner", "-loglevel", "error", "-protocol_whitelist", "file,pipe",
                    "-i",output.toString(),"-frames:v","1","-vf","scale=480:-2",thumbnail.toString()),60);
            String key = "playback/" + UUID.randomUUID() + ".mp4";
            String poster = "posters/" + UUID.randomUUID() + ".jpg";
            stage = "private storage";
            storage.store(key, "video/mp4", output);
            progress(job, 97);
            storage.store(poster, "image/jpeg", thumbnail);
            db.sql("""
                    UPDATE media_uploads SET status='READY',processing_percent=100,playback_key=?,thumbnail_key=?,
                        finished_at=CURRENT_TIMESTAMP(6)
                    WHERE id=? AND status='PROCESSING'
                    """).params(key, poster, job.id()).update();
        } catch (InterruptedException error) {
            Thread.currentThread().interrupt();
            failed(job.id());
        } catch (IOException | RuntimeException error) {
            failed(job.id());
            LOG.warn("Processing failed during {} for media job {} ({})", stage, job.id(), error.getClass().getSimpleName());
        } finally {
            if (temp != null) {
                remove(temp.resolve("input.mov"));
                remove(temp.resolve("playback.mp4"));
                remove(temp.resolve("poster.jpg"));
                remove(temp.resolve("duration.txt"));
                remove(temp.resolve("progress.txt"));
                remove(temp);
            }
        }
    }

    private void progress(Job job, int percent) {
        db.sql("""
                UPDATE media_uploads SET processing_percent=?
                WHERE id=? AND status='PROCESSING' AND processing_percent<?
                """).params(percent, job.id(), percent).update();
    }

    private double duration(Path input, Path result) throws InterruptedException {
        try {
            run(List.of(ffprobe, "-v", "error", "-protocol_whitelist", "file,pipe", "-f", "mov",
                    "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1",
                    input.toString()), 30, ProcessBuilder.Redirect.to(result.toFile()));
            double seconds = Double.parseDouble(Files.readString(result).strip());
            return Double.isFinite(seconds) && seconds > 0 ? seconds : 0;
        } catch (IOException | NumberFormatException error) {
            // Unknown duration doesn't prevent conversion; report completed stages instead.
            return 0;
        }
    }

    private static String progressTail(Path path) throws IOException {
        try (var file = new RandomAccessFile(path.toFile(), "r")) {
            long size = file.length();
            int length = (int) Math.min(size, 4096);
            byte[] bytes = new byte[length];
            file.seek(size - length);
            file.readFully(bytes);
            return new String(bytes, StandardCharsets.US_ASCII);
        }
    }

    static int transcodePercent(String output, double durationSeconds) {
        double processedMicros = 0;
        var times = TRANSCODE_TIME.matcher(output);
        while (times.find()) processedMicros = Math.max(processedMicros, Double.parseDouble(times.group(1)));
        double fraction = Math.min(1, processedMicros / (durationSeconds * 1_000_000));
        return 20 + (int) (fraction * 70);
    }

    private void failed(long id) {
        db.sql("""
                UPDATE media_uploads SET status='FAILED',failure_code='VALIDATION_OR_PROCESSING_FAILED',
                    finished_at=CURRENT_TIMESTAMP(6) WHERE id=? AND status='PROCESSING'
                """).param(id).update();
    }

    private static void run(List<String> command, long seconds) throws IOException, InterruptedException {
        run(command, seconds, ProcessBuilder.Redirect.DISCARD);
    }

    private static void run(List<String> command, long seconds, ProcessBuilder.Redirect output)
            throws IOException, InterruptedException {
        var process = new ProcessBuilder(command).redirectOutput(output)
                .redirectError(ProcessBuilder.Redirect.DISCARD).start();
        try {
            if (!process.waitFor(seconds, TimeUnit.SECONDS) || process.exitValue() != 0) {
                throw new IOException("Media validation or conversion failed.");
            }
        } finally {
            if (process.isAlive()) process.destroyForcibly();
        }
    }

    private static void remove(Path path) {
        try {
            Files.deleteIfExists(path);
        } catch (IOException error) {
            LOG.warn("Could not remove a temporary media file.");
        }
    }
}
