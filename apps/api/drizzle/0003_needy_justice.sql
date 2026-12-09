CREATE TABLE "payments" (
	"id" uuid PRIMARY KEY NOT NULL,
	"order_id" uuid NOT NULL,
	"method" text NOT NULL,
	"status" text NOT NULL,
	"amount_cents" integer NOT NULL,
	"external_id" text,
	"failure_reason" text,
	"metadata_json" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payments_external_id_unique" UNIQUE("external_id"),
	CONSTRAINT "chk_payments_method" CHECK ("payments"."method" IN ('PIX', 'CARD')),
	CONSTRAINT "chk_payments_status" CHECK ("payments"."status" IN ('PENDING', 'APPROVED', 'FAILED', 'REFUNDED')),
	CONSTRAINT "chk_payments_amount_cents" CHECK ("payments"."amount_cents" >= 0)
);
--> statement-breakpoint
CREATE TABLE "tickets" (
	"id" uuid PRIMARY KEY NOT NULL,
	"order_item_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"sector_id" uuid NOT NULL,
	"seat_id" uuid,
	"owner_id" uuid NOT NULL,
	"owner_cpf_hash" text NOT NULL,
	"owner_name" text NOT NULL,
	"pricing_tier" text NOT NULL,
	"status" text NOT NULL,
	"totp_secret_encrypted" text NOT NULL,
	"transfer_version" integer DEFAULT 1 NOT NULL,
	"checked_in_at" timestamp with time zone,
	"checked_in_gate" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tickets_order_item_id_unique" UNIQUE("order_item_id"),
	CONSTRAINT "chk_tickets_pricing_tier" CHECK ("tickets"."pricing_tier" IN ('FULL', 'HALF')),
	CONSTRAINT "chk_tickets_status" CHECK ("tickets"."status" IN ('ACTIVE', 'CHECKED_IN', 'CANCELLED', 'CONFLICT_FLAGGED')),
	CONSTRAINT "chk_tickets_transfer_version" CHECK ("tickets"."transfer_version" >= 1)
);
--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_order_item_id_order_items_id_fk" FOREIGN KEY ("order_item_id") REFERENCES "public"."order_items"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_payments_order_id" ON "payments" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "idx_tickets_owner_id" ON "tickets" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "idx_tickets_event_id" ON "tickets" USING btree ("event_id");