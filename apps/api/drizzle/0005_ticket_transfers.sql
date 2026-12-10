CREATE TABLE IF NOT EXISTS "ticket_transfers" (
  "id" uuid PRIMARY KEY NOT NULL,
  "ticket_id" uuid NOT NULL REFERENCES "tickets"("id") ON DELETE CASCADE,
  "from_user_id" uuid NOT NULL,
  "to_user_id" uuid NOT NULL,
  "to_cpf_hash" text NOT NULL,
  "transfer_version" integer NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "idx_ticket_transfers_ticket_id" ON "ticket_transfers" ("ticket_id");
