package com.aibuddy.lms.media;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class MediaWorkerTest {
    @Test
    void measuresCompletedTranscodeTimestampsWithoutReportingFinalCompletion() {
        assertThat(MediaWorker.transcodePercent("out_time_us=N/A\n", 20)).isEqualTo(20);
        assertThat(MediaWorker.transcodePercent("out_time_us=10000000\nout_time_us=19000000", 20)).isEqualTo(55);
        assertThat(MediaWorker.transcodePercent("out_time_us=30000000\n", 20)).isEqualTo(90);
    }
}
