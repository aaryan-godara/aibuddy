ALTER TABLE media_uploads
    ADD COLUMN processing_percent TINYINT UNSIGNED NOT NULL DEFAULT 0,
    ADD CONSTRAINT chk_media_processing_percent CHECK (processing_percent <= 100);
