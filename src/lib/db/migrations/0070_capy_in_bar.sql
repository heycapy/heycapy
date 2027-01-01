-- Dropped and added back so everyone starts with capy in the bar: off used to mean off on phones
-- only, so nobody's saved value says they want it gone everywhere. Rebuilding the table for a new
-- default, as drizzle would, also drops its triggers
ALTER TABLE `user_settings` DROP COLUMN `bar_capy`;--> statement-breakpoint
ALTER TABLE `user_settings` ADD `bar_capy` integer DEFAULT true NOT NULL;
