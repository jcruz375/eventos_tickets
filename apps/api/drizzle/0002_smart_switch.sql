CREATE TABLE "event_cpf_quotas" (
	"event_id" uuid NOT NULL,
	"cpf_hash" text NOT NULL,
	"reserved_count" integer DEFAULT 0 NOT NULL,
	"owned_count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "event_cpf_quotas_event_id_cpf_hash_pk" PRIMARY KEY("event_id","cpf_hash"),
	CONSTRAINT "chk_event_cpf_quotas_counts" CHECK ("event_cpf_quotas"."reserved_count" >= 0 AND "event_cpf_quotas"."owned_count" >= 0)
);
--> statement-breakpoint
CREATE TABLE "order_items" (
	"id" uuid PRIMARY KEY NOT NULL,
	"order_id" uuid NOT NULL,
	"sector_id" uuid NOT NULL,
	"batch_id" uuid NOT NULL,
	"seat_id" uuid,
	"pricing_tier" text NOT NULL,
	"unit_price_cents" integer NOT NULL,
	"status" text NOT NULL,
	CONSTRAINT "chk_order_items_pricing_tier" CHECK ("order_items"."pricing_tier" IN ('FULL', 'HALF')),
	CONSTRAINT "chk_order_items_unit_price_cents" CHECK ("order_items"."unit_price_cents" >= 0),
	CONSTRAINT "chk_order_items_status" CHECK ("order_items"."status" IN ('RESERVED', 'SOLD', 'EXPIRED', 'CANCELLED'))
);
--> statement-breakpoint
CREATE TABLE "orders" (
	"id" uuid PRIMARY KEY NOT NULL,
	"event_id" uuid NOT NULL,
	"buyer_id" uuid NOT NULL,
	"buyer_cpf_hash" text NOT NULL,
	"status" text NOT NULL,
	"fraud_status" text DEFAULT 'CLEAR' NOT NULL,
	"total_cents" integer NOT NULL,
	"idempotency_key" text,
	"expires_at" timestamp with time zone NOT NULL,
	"paid_at" timestamp with time zone,
	"cancelled_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "orders_idempotency_key_unique" UNIQUE("idempotency_key"),
	CONSTRAINT "chk_orders_status" CHECK ("orders"."status" IN ('RESERVED', 'PAID', 'EXPIRED', 'CANCELLED', 'REFUNDED')),
	CONSTRAINT "chk_orders_fraud_status" CHECK ("orders"."fraud_status" IN ('CLEAR', 'FLAGGED', 'BLOCKED')),
	CONSTRAINT "chk_orders_total_cents" CHECK ("orders"."total_cents" >= 0)
);
--> statement-breakpoint
CREATE TABLE "outbox_events" (
	"id" uuid PRIMARY KEY NOT NULL,
	"aggregate_type" text NOT NULL,
	"aggregate_id" uuid NOT NULL,
	"event_type" text NOT NULL,
	"payload_json" jsonb NOT NULL,
	"trace_context_json" jsonb,
	"status" text DEFAULT 'PENDING' NOT NULL,
	"retry_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_at" timestamp with time zone,
	CONSTRAINT "chk_outbox_events_status" CHECK ("outbox_events"."status" IN ('PENDING', 'PUBLISHED', 'FAILED')),
	CONSTRAINT "chk_outbox_events_retry_count" CHECK ("outbox_events"."retry_count" >= 0)
);
--> statement-breakpoint
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "uq_active_seat_order_item" ON "order_items" USING btree ("seat_id") WHERE "order_items"."seat_id" IS NOT NULL AND "order_items"."status" IN ('RESERVED', 'SOLD');--> statement-breakpoint
CREATE INDEX "idx_order_items_order_id" ON "order_items" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "idx_orders_expiring" ON "orders" USING btree ("expires_at") WHERE "orders"."status" = 'RESERVED';--> statement-breakpoint
CREATE INDEX "idx_orders_event_buyer" ON "orders" USING btree ("event_id","buyer_id");--> statement-breakpoint
CREATE INDEX "idx_outbox_pending" ON "outbox_events" USING btree ("created_at") WHERE "outbox_events"."status" = 'PENDING';