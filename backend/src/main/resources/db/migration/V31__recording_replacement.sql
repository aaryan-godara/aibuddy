ALTER TABLE lessons
    ADD COLUMN replacement_media_id BIGINT NULL,
    ADD CONSTRAINT fk_lesson_replacement_media FOREIGN KEY (replacement_media_id) REFERENCES media_uploads(id);
