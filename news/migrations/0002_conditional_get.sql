-- Validators from the last successful fetch, sent back as
-- If-None-Match / If-Modified-Since so unchanged feeds answer 304.
ALTER TABLE source_state ADD COLUMN etag TEXT;
ALTER TABLE source_state ADD COLUMN last_modified TEXT;
