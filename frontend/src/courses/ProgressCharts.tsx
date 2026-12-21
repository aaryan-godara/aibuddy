import studyArtwork from '../assets/study-progress.png';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError, get } from '../identity/api';
import { Load } from './course-ui';

type CourseProgress = {
  lessons: number;
  completed: number;
  quizzes: number;
  quizzesSubmitted: number;
  present: number;
  absent: number;
  unmarked: number;
  assignments: number;
  submittedAssignments: number;
  averageQuizPercent: number | null;
  averageAssignmentPercent: number | null;
};

const progressPath = (course: string | number) => `/student/courses/${course}/progress`;

export function useProgressCache(refreshMs: number) {
  const [entries, setEntries] = useState<Record<number, CourseProgress | null>>({});
  const pending = useRef(new Set<number>());
  const updated = useRef(new Map<number, number>());
  const load = useCallback(async (id: number, force = false) => {
    if (pending.current.has(id) || (!force && Date.now() - (updated.current.get(id) ?? -Infinity) < refreshMs)) return;
    pending.current.add(id);
    try {
      const data = await get<CourseProgress>(progressPath(id));
      setEntries(current => ({ ...current, [id]: data }));
    } catch (error) {
      const denied = error instanceof ApiError && [401, 403, 404].includes(error.status);
      setEntries(current => denied || current[id] === undefined ? { ...current, [id]: null } : current);
    } finally {
      updated.current.set(id, Date.now());
      pending.current.delete(id);
    }
  }, [refreshMs]);
  return { entries, load };
}

export function usePrepareCourseProgress(load: (id: number, force?: boolean) => Promise<void>, refreshMs: number,
  selected?: number, next?: number, previous?: number) {
  useEffect(() => {
    for (const id of new Set([selected, next, previous])) {
      if (id !== undefined) void load(id);
    }
  }, [load, selected, next, previous]);

  useEffect(() => {
    if (selected === undefined) return;
    function refresh() {
      if (!document.hidden && selected !== undefined) void load(selected, true);
    }
    const timer = window.setInterval(refresh, refreshMs);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, [load, refreshMs, selected]);
}

export function ProgressBar({ label, count, total, status }: {
  label: string; count: number; total: number; status?: string;
}) {
  return <div className="progress-bar">
    <div><strong>{label}</strong><span>{count} / {total} {status}</span></div>
    <meter aria-label={label} min={0} max={Math.max(1, total)} value={count} />
  </div>;
}

function ScoreBar({ label, score, empty }: { label: string; score: number | null; empty: string }) {
  return <div className="progress-bar">
    <div><strong>{label}</strong><span>{score == null ? empty : Number(score.toFixed(1)) + '%'}</span></div>
    {score != null && <meter aria-label={label} min={0} max={100} value={score} />}
  </div>;
}

export function CourseProgressCharts({ course, courseTitle, refreshMs }: {
  course: string; courseTitle?: string; refreshMs?: number;
}) {
  return <Load<CourseProgress> endpoint={progressPath(course)} refreshMs={refreshMs ?? 30_000}>{data =>
    <CourseProgressCard data={data} courseTitle={courseTitle} />
  }</Load>;
}

export function CourseProgressCard({ data, courseTitle, retry }: {
  data?: CourseProgress | null; courseTitle?: string; retry?: () => void;
}) {
    const marked = data ? data.present + data.absent : 0;
    return <section className="workspace-panel progress-section">
      <header className="progress-heading">
        <div><h2>My course progress</h2>{courseTitle && <p>{courseTitle}</p>}</div>
        <img src={studyArtwork} alt="" width={720} height={480} loading="lazy" />
      </header>
      <div className="progress-grid">{data ? <>
        {data.lessons ? <ProgressBar label="Lesson progress" count={data.completed} total={data.lessons} status="completed" />
          : <p>No published lessons yet.</p>}
        {data.quizzes ? <ScoreBar label="Quiz average" score={data.averageQuizPercent}
            empty={data.quizzesSubmitted ? 'Pending Evaluation' : 'Not Attempted'} />
          : <p>No published quizzes yet.</p>}
        {data.assignments ? <ScoreBar label="Assignment average" score={data.averageAssignmentPercent}
            empty={data.submittedAssignments ? 'Pending Evaluation' : 'Not Submitted'} />
          : <p>No published assignments yet.</p>}
        {data.quizzes > 0 && <ProgressBar label="Quizzes attempted" count={data.quizzesSubmitted} total={data.quizzes} />}
        {data.assignments > 0 && <ProgressBar label="Assignments attempted" count={data.submittedAssignments} total={data.assignments} />}
        {marked ? <ProgressBar label="Attendance" count={data.present} total={marked} status={data.unmarked ? `marked present · ${data.unmarked} unmarked` : 'marked present'} />
          : <p>{data.unmarked ? `Attendance · Unmarked: ${data.unmarked}` : 'No attendance marks published yet.'}</p>}
      </> : data === null ? <div role="alert">
        Course progress is unavailable. {retry && <button type="button" onClick={retry}>Try again</button>}
      </div> : <p role="status">Loading course progress…</p>}</div>
    </section>;
}
