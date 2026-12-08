CREATE TABLE "events" (
	"id" uuid PRIMARY KEY NOT NULL,
	"organizer_id" uuid NOT NULL,
	"title" text NOT NULL,
	"slug" text NOT NULL,
	"description" text,
	"venue_name" text NOT NULL,
	"status" text NOT NULL,
	"cover_image_key" text,
	"map_layout_json" jsonb NOT NULL,
	"sales_open_at" timestamp with time zone NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"max_tickets_per_cpf" integer DEFAULT 4 NOT NULL,
	"transfer_cutoff_hours" integer DEFAULT 2 NOT NULL,
	"reservation_ttl_seconds" integer DEFAULT 600 NOT NULL,
	"max_concurrent_buyers" integer DEFAULT 500 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "events_slug_unique" UNIQUE("slug"),
	CONSTRAINT "chk_events_dates" CHECK ("events"."starts_at" >= "events"."sales_open_at"),
	CONSTRAINT "chk_events_max_tickets_per_cpf" CHECK ("events"."max_tickets_per_cpf" >= 1 AND "events"."max_tickets_per_cpf" <= 20),
	CONSTRAINT "chk_events_transfer_cutoff" CHECK ("events"."transfer_cutoff_hours" >= 0),
	CONSTRAINT "chk_events_reservation_ttl" CHECK ("events"."reservation_ttl_seconds" >= 60 AND "events"."reservation_ttl_seconds" <= 3600),
	CONSTRAINT "chk_events_max_concurrent_buyers" CHECK ("events"."max_concurrent_buyers" >= 1)
);
--> statement-breakpoint
CREATE TABLE "seats" (
	"id" uuid PRIMARY KEY NOT NULL,
	"sector_id" uuid NOT NULL,
	"row_label" text NOT NULL,
	"col_number" integer NOT NULL,
	"code" text NOT NULL,
	"status" text NOT NULL,
	"is_blocked" boolean DEFAULT false NOT NULL,
	CONSTRAINT "chk_seats_col_number" CHECK ("seats"."col_number" >= 1),
	CONSTRAINT "chk_seats_status" CHECK ("seats"."status" IN ('AVAILABLE', 'RESERVED', 'SOLD', 'BLOCKED'))
);
--> statement-breakpoint
CREATE TABLE "sectors" (
	"id" uuid PRIMARY KEY NOT NULL,
	"event_id" uuid NOT NULL,
	"name" text NOT NULL,
	"kind" text NOT NULL,
	"capacity" integer NOT NULL,
	"half_price_ratio" numeric(4, 2) DEFAULT '0.40' NOT NULL,
	"half_price_quota" integer NOT NULL,
	"half_price_reserved_count" integer DEFAULT 0 NOT NULL,
	"half_price_sold_count" integer DEFAULT 0 NOT NULL,
	"svg_shape_json" jsonb NOT NULL,
	"grid_config_json" jsonb,
	CONSTRAINT "chk_sectors_kind" CHECK ("sectors"."kind" IN ('GENERAL_ADMISSION', 'SEATED')),
	CONSTRAINT "chk_sectors_capacity" CHECK ("sectors"."capacity" >= 1),
	CONSTRAINT "chk_sectors_half_price_ratio" CHECK ("sectors"."half_price_ratio" >= 0 AND "sectors"."half_price_ratio" <= 1),
	CONSTRAINT "chk_sectors_half_price_quota" CHECK ("sectors"."half_price_quota" >= 0 AND "sectors"."half_price_quota" <= "sectors"."capacity"),
	CONSTRAINT "chk_sectors_half_price_counts" CHECK ("sectors"."half_price_reserved_count" >= 0 AND "sectors"."half_price_sold_count" >= 0 AND "sectors"."half_price_reserved_count" + "sectors"."half_price_sold_count" <= "sectors"."half_price_quota")
);
--> statement-breakpoint
CREATE TABLE "ticket_batches" (
	"id" uuid PRIMARY KEY NOT NULL,
	"sector_id" uuid NOT NULL,
	"name" text NOT NULL,
	"sort_order" integer NOT NULL,
	"price_cents" integer NOT NULL,
	"capacity" integer NOT NULL,
	"reserved_count" integer DEFAULT 0 NOT NULL,
	"sold_count" integer DEFAULT 0 NOT NULL,
	"status" text NOT NULL,
	"starts_at" timestamp with time zone,
	"ends_at" timestamp with time zone,
	CONSTRAINT "chk_ticket_batches_sort_order" CHECK ("ticket_batches"."sort_order" >= 1),
	CONSTRAINT "chk_ticket_batches_price_cents" CHECK ("ticket_batches"."price_cents" >= 0),
	CONSTRAINT "chk_ticket_batches_capacity" CHECK ("ticket_batches"."capacity" >= 1),
	CONSTRAINT "chk_ticket_batches_counts" CHECK ("ticket_batches"."reserved_count" >= 0 AND "ticket_batches"."sold_count" >= 0 AND "ticket_batches"."reserved_count" + "ticket_batches"."sold_count" <= "ticket_batches"."capacity"),
	CONSTRAINT "chk_ticket_batches_dates" CHECK ("ticket_batches"."starts_at" IS NULL OR "ticket_batches"."ends_at" IS NULL OR "ticket_batches"."ends_at" > "ticket_batches"."starts_at")
);
--> statement-breakpoint
ALTER TABLE "seats" ADD CONSTRAINT "seats_sector_id_sectors_id_fk" FOREIGN KEY ("sector_id") REFERENCES "public"."sectors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sectors" ADD CONSTRAINT "sectors_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ticket_batches" ADD CONSTRAINT "ticket_batches_sector_id_sectors_id_fk" FOREIGN KEY ("sector_id") REFERENCES "public"."sectors"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_events_organizer_id" ON "events" USING btree ("organizer_id");--> statement-breakpoint
CREATE INDEX "idx_events_status_starts_at" ON "events" USING btree ("status","starts_at");--> statement-breakpoint
CREATE INDEX "idx_seats_sector_id" ON "seats" USING btree ("sector_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_seats_sector_code" ON "seats" USING btree ("sector_id","code");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_seats_sector_row_col" ON "seats" USING btree ("sector_id","row_label","col_number");--> statement-breakpoint
CREATE INDEX "idx_sectors_event_id" ON "sectors" USING btree ("event_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_sectors_event_name" ON "sectors" USING btree ("event_id","name");--> statement-breakpoint
CREATE INDEX "idx_ticket_batches_sector_id" ON "ticket_batches" USING btree ("sector_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_ticket_batches_sector_sort_order" ON "ticket_batches" USING btree ("sector_id","sort_order");