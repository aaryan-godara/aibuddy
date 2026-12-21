package com.aibuddy.lms.course;

/** Shared SQL fragments for reports, scoped to the caller's authorized roster. */
public final class LearningMetrics {
    private LearningMetrics() {}

    // No synthetic writes: missing marks do not compete with reviewed Excel versions.
    // Zoom timestamps are milliseconds; manual meetings use the scheduled end.
    public static final String ATTENDANCE = """
            CASE WHEN l.status='CANCELLED' THEN 'CANCELLED'
                 WHEN a.status IS NOT NULL THEN a.status
                 WHEN l.status='ENDED' AND l.provider_event_at>0 THEN
                      IF(l.provider_event_at+3600000<=UNIX_TIMESTAMP(CURRENT_TIMESTAMP(6))*1000,'UNMARKED','PENDING')
                 WHEN TIMESTAMPADD(MINUTE,l.duration_minutes+60,l.begins_at)<=CURRENT_TIMESTAMP(6) THEN 'UNMARKED'
                 WHEN l.begins_at>CURRENT_TIMESTAMP(6) THEN 'UPCOMING'
                 ELSE 'PENDING' END
            """;

    // One contribution per student and published item, not one per retry.
    public static final String GRADES = """
            assessment_marks AS (
                SELECT r.student_id,a.assessment_kind,a.max_marks,s.marks,
                    EXISTS(SELECT 1 FROM assignment_submissions x
                        WHERE x.assignment_id=a.id AND x.student_id=r.student_id) AS submitted
                FROM roster r JOIN assignments a ON a.course_id=r.course_id
                    AND a.published_at IS NOT NULL AND a.deleted_at IS NULL
                LEFT JOIN assignment_submissions s ON s.id=(SELECT latest.id FROM assignment_submissions latest
                    WHERE latest.assignment_id=a.id AND latest.student_id=r.student_id
                      AND latest.released_at IS NOT NULL AND latest.marks IS NOT NULL
                    ORDER BY latest.number DESC LIMIT 1)
                UNION ALL
                SELECT r.student_id,'QUIZ',COALESCE(q.max_points,JSON_LENGTH(q.questions)),
                    MAX(qa.score),COUNT(qa.id)>0
                FROM roster r JOIN quizzes q ON q.course_id=r.course_id
                    AND q.published_at IS NOT NULL AND q.deleted_at IS NULL
                LEFT JOIN quiz_attempts qa ON qa.quiz_id=q.id AND qa.student_id=r.student_id AND qa.submitted_at IS NOT NULL
                GROUP BY r.student_id,q.id
            )
            """;

    public static final String TOTALS = """
            performance AS (
                SELECT COUNT(IF(assessment_kind='QUIZ',1,NULL)) AS quizzes,
                       COUNT(IF(assessment_kind='QUIZ' AND submitted,1,NULL)) AS submitted_quizzes,
                       AVG(IF(assessment_kind='QUIZ',100.0*marks/NULLIF(max_marks,0),NULL)) AS average_quiz_percent,
                       COUNT(IF(assessment_kind='ASSIGNMENT',1,NULL)) AS assignments,
                       COUNT(IF(assessment_kind='ASSIGNMENT' AND submitted,1,NULL)) AS submitted_assignments,
                       COUNT(IF(assessment_kind='ASSIGNMENT',marks,NULL)) AS released_assignments,
                       AVG(IF(assessment_kind='ASSIGNMENT',100.0*marks/NULLIF(max_marks,0),NULL)) AS average_assignment_percent
                FROM assessment_marks
            )
            """;
}
