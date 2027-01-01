ALTER TABLE `user_settings` ADD `bar_bucket` text DEFAULT 'name' NOT NULL;--> statement-breakpoint
ALTER TABLE `user_settings` ADD `bar_add` text DEFAULT 'wide' NOT NULL;--> statement-breakpoint
ALTER TABLE `user_settings` ADD `bar_search` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `user_settings` ADD `bar_capy` integer DEFAULT false NOT NULL;