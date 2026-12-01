-- V9: Allow REVOKED status in pitch_requests status check constraint
ALTER TABLE pitch_requests DROP CONSTRAINT IF EXISTS pitch_requests_status_check;

ALTER TABLE pitch_requests
    ADD CONSTRAINT pitch_requests_status_check
    CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED', 'COMPLETED', 'REVOKED'));
