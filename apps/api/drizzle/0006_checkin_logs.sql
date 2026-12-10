CREATE TABLE IF NOT EXISTS "checkin_logs" (
  "id" uuid PRIMARY KEY NOT NULL,
  "event_id" uuid NOT NULL REFERENCES "events"("id") ON DELETE CASCADE,
  "ticket_id" uuid REFERENCES "tickets"("id") ON DELETE SET NULL,
  "staff_user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT,
  "gate_name" text NOT NULL,
  "result" text NOT NULL,
  "was_offline" boolean DEFAULT false NOT NULL,
  "client_scan_id" text NOT NULL,
  "scanned_at" timestamp with time zone NOT NULL,
  "synced_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "checkin_logs_client_scan_id_unique" UNIQUE("client_scan_id")
);

CREATE INDEX IF NOT EXISTS "idx_checkin_logs_event_result" ON "checkin_logs" ("event_id", "result");
