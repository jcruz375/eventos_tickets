CREATE TABLE IF NOT EXISTS "fraud_signals" (
  "id" uuid PRIMARY KEY NOT NULL,
  "order_id" uuid NOT NULL,
  "user_id" uuid NOT NULL,
  "event_id" uuid NOT NULL,
  "signal_type" text NOT NULL,
  "score" integer NOT NULL,
  "details_json" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "status" text NOT NULL DEFAULT 'OPEN',
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "reviewed_at" timestamp with time zone,
  "reviewed_by" uuid,
  CONSTRAINT "chk_fraud_signals_score" CHECK ("score" >= 0 AND "score" <= 100),
  CONSTRAINT "chk_fraud_signals_status" CHECK ("status" IN ('OPEN', 'REVIEWED', 'DISMISSED', 'CANCELLED'))
);

CREATE INDEX IF NOT EXISTS "idx_fraud_signals_event_status" ON "fraud_signals" ("event_id", "status", "created_at" DESC);
CREATE INDEX IF NOT EXISTS "idx_fraud_signals_order_id" ON "fraud_signals" ("order_id");
