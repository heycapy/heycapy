CREATE TRIGGER `user_settings_timezone_touch_memberships` AFTER UPDATE OF `timezone` ON `user_settings` WHEN NEW.`timezone` <> OLD.`timezone` BEGIN
	UPDATE `bucket_members` SET `rev` = `rev` WHERE `user_id` = NEW.`user_id`;
END;--> statement-breakpoint
CREATE TRIGGER `user_settings_created_touch_memberships` AFTER INSERT ON `user_settings` BEGIN
	UPDATE `bucket_members` SET `rev` = `rev` WHERE `user_id` = NEW.`user_id`;
END;--> statement-breakpoint
UPDATE `bucket_members` SET `rev` = `rev`;
