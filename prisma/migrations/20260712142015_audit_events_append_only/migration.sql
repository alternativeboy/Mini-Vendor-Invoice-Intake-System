-- Enforce append-only at the DB level: audit_events rows can be inserted
-- but never updated or deleted, regardless of what application code does.
-- This is the whole point of the Hash Chain (see CONTEXT.md) — integrity
-- can't depend on every caller remembering not to mutate history.

CREATE OR REPLACE FUNCTION reject_audit_events_mutation()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'audit_events is append-only: % is not allowed', TG_OP;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER audit_events_no_update
  BEFORE UPDATE ON "audit_events"
  FOR EACH ROW
  EXECUTE FUNCTION reject_audit_events_mutation();

CREATE TRIGGER audit_events_no_delete
  BEFORE DELETE ON "audit_events"
  FOR EACH ROW
  EXECUTE FUNCTION reject_audit_events_mutation();
