-- hot-path indexes: drive lists, my applications, notifications, resources, offers
CREATE INDEX IF NOT EXISTS "drives_college_status_deadline_idx" ON "drives" ("college_id","status","apply_deadline");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "drives_company_status_idx" ON "drives" ("company_id","status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "applications_student_applied_idx" ON "applications" ("student_id","applied_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "applications_drive_status_idx" ON "applications" ("drive_id","status");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "notifications_user_read_created_idx" ON "notifications" ("user_id","is_read","created_at");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "prep_resources_college_active_category_idx" ON "prep_resources" ("college_id","is_active","category","sort_order");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "prep_resources_skill_idx" ON "prep_resources" ("skill_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "prep_resources_company_idx" ON "prep_resources" ("company_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "offers_student_created_idx" ON "offers" ("student_id","created_at");
