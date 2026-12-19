CREATE TABLE "drive_batches" (
	"drive_id" uuid NOT NULL,
	"batch_id" uuid NOT NULL,
	CONSTRAINT "drive_batches_drive_id_batch_id_pk" PRIMARY KEY("drive_id","batch_id")
);
--> statement-breakpoint
CREATE TABLE "drive_change_log" (
	"id" uuid PRIMARY KEY NOT NULL,
	"drive_id" uuid NOT NULL,
	"changed_by" uuid NOT NULL,
	"field" varchar(50) NOT NULL,
	"old_value" text,
	"new_value" text,
	"reason" varchar(300),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "drive_departments" (
	"drive_id" uuid NOT NULL,
	"department_id" uuid NOT NULL,
	CONSTRAINT "drive_departments_drive_id_department_id_pk" PRIMARY KEY("drive_id","department_id")
);
--> statement-breakpoint
CREATE TABLE "drive_skills" (
	"drive_id" uuid NOT NULL,
	"skill_id" uuid NOT NULL,
	CONSTRAINT "drive_skills_drive_id_skill_id_pk" PRIMARY KEY("drive_id","skill_id")
);
--> statement-breakpoint
CREATE TABLE "drives" (
	"id" uuid PRIMARY KEY NOT NULL,
	"college_id" uuid NOT NULL,
	"company_id" uuid NOT NULL,
	"title" varchar(200) NOT NULL,
	"role_title" varchar(200) NOT NULL,
	"description" text,
	"location" varchar(200),
	"work_mode" varchar(20) DEFAULT 'ONSITE' NOT NULL,
	"package_min_lpa" numeric(6, 2),
	"package_max_lpa" numeric(6, 2),
	"openings" integer,
	"apply_deadline" timestamp with time zone NOT NULL,
	"status" varchar(20) DEFAULT 'DRAFT' NOT NULL,
	"resume_required" boolean DEFAULT true NOT NULL,
	"min_cgpa" numeric(4, 2),
	"max_backlogs" smallint,
	"min_tenth_percent" numeric(5, 2),
	"min_twelfth_percent" numeric(5, 2),
	"max_gap_years" smallint,
	"gender_criterion" varchar(10),
	"created_by" uuid NOT NULL,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "drives_work_mode_check" CHECK ("drives"."work_mode" in ('ONSITE','REMOTE','HYBRID')),
	CONSTRAINT "drives_status_check" CHECK ("drives"."status" in ('DRAFT','PUBLISHED','CLOSED','CANCELLED')),
	CONSTRAINT "drives_gender_check" CHECK ("drives"."gender_criterion" is null or "drives"."gender_criterion" in ('MALE','FEMALE','OTHER'))
);
--> statement-breakpoint
ALTER TABLE "drive_batches" ADD CONSTRAINT "drive_batches_drive_id_drives_id_fk" FOREIGN KEY ("drive_id") REFERENCES "public"."drives"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "drive_batches" ADD CONSTRAINT "drive_batches_batch_id_batches_id_fk" FOREIGN KEY ("batch_id") REFERENCES "public"."batches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "drive_change_log" ADD CONSTRAINT "drive_change_log_drive_id_drives_id_fk" FOREIGN KEY ("drive_id") REFERENCES "public"."drives"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "drive_change_log" ADD CONSTRAINT "drive_change_log_changed_by_users_id_fk" FOREIGN KEY ("changed_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "drive_departments" ADD CONSTRAINT "drive_departments_drive_id_drives_id_fk" FOREIGN KEY ("drive_id") REFERENCES "public"."drives"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "drive_departments" ADD CONSTRAINT "drive_departments_department_id_departments_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."departments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "drive_skills" ADD CONSTRAINT "drive_skills_drive_id_drives_id_fk" FOREIGN KEY ("drive_id") REFERENCES "public"."drives"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "drive_skills" ADD CONSTRAINT "drive_skills_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "drives" ADD CONSTRAINT "drives_college_id_colleges_id_fk" FOREIGN KEY ("college_id") REFERENCES "public"."colleges"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "drives" ADD CONSTRAINT "drives_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "drives" ADD CONSTRAINT "drives_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;