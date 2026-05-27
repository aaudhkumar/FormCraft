ALTER TYPE "public"."field_type" ADD VALUE 'dropdown';--> statement-breakpoint
ALTER TYPE "public"."field_type" ADD VALUE 'password';--> statement-breakpoint
ALTER TYPE "public"."field_type" ADD VALUE 'heading';--> statement-breakpoint
ALTER TYPE "public"."field_type" ADD VALUE 'divider';--> statement-breakpoint
ALTER TYPE "public"."field_type" ADD VALUE 'description';--> statement-breakpoint
ALTER TABLE "forms" ADD COLUMN "settings_config" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "forms" ADD COLUMN "theme_config" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "forms" ADD COLUMN "public_metadata" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "forms" ADD COLUMN "response_config" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "forms" ADD COLUMN "security_config" jsonb DEFAULT '{}'::jsonb NOT NULL;