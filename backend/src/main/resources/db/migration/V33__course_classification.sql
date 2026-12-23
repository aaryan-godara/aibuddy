ALTER TABLE courses
    ADD COLUMN audience VARCHAR(7) CHARACTER SET ascii COLLATE ascii_bin NULL,
    ADD COLUMN school_level VARCHAR(12) CHARACTER SET ascii COLLATE ascii_bin NULL,
    ADD CONSTRAINT ck_courses_classification CHECK (
        CASE audience
            WHEN 'SCHOOL' THEN school_level IS NOT NULL AND school_level IN ('BASIC', 'INTERMEDIATE', 'ADVANCED')
            WHEN 'COLLEGE' THEN school_level IS NULL
            ELSE audience IS NULL AND school_level IS NULL
        END = TRUE
    );
