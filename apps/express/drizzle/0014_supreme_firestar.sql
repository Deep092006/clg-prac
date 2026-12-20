CREATE TABLE "prep_progress" (
	"id" uuid PRIMARY KEY NOT NULL,
	"student_id" uuid NOT NULL,
	"resource_id" uuid NOT NULL,
	"status" varchar(10) DEFAULT 'TODO' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "prep_progress_status_check" CHECK ("prep_progress"."status" in ('TODO','DONE'))
);
--> statement-breakpoint
CREATE TABLE "prep_resources" (
	"id" uuid PRIMARY KEY NOT NULL,
	"college_id" uuid NOT NULL,
	"title" varchar(160) NOT NULL,
	"url" varchar(500) NOT NULL,
	"description" varchar(300),
	"category" varchar(20) NOT NULL,
	"type" varchar(15) NOT NULL,
	"difficulty" varchar(15) NOT NULL,
	"skill_id" uuid,
	"company_id" uuid,
	"is_free" boolean DEFAULT true NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "prep_resources_category_check" CHECK ("prep_resources"."category" in ('DSA','APTITUDE','CORE_CS','SQL','WEB','SYSTEM_DESIGN','HR','COMPANY')),
	CONSTRAINT "prep_resources_type_check" CHECK ("prep_resources"."type" in ('WEBSITE','VIDEO','PRACTICE','ARTICLE','PDF')),
	CONSTRAINT "prep_resources_difficulty_check" CHECK ("prep_resources"."difficulty" in ('BEGINNER','INTERMEDIATE','ADVANCED'))
);
--> statement-breakpoint
ALTER TABLE "prep_progress" ADD CONSTRAINT "prep_progress_student_id_users_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prep_progress" ADD CONSTRAINT "prep_progress_resource_id_prep_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."prep_resources"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prep_resources" ADD CONSTRAINT "prep_resources_college_id_colleges_id_fk" FOREIGN KEY ("college_id") REFERENCES "public"."colleges"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prep_resources" ADD CONSTRAINT "prep_resources_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prep_resources" ADD CONSTRAINT "prep_resources_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prep_resources" ADD CONSTRAINT "prep_resources_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "prep_progress_student_resource_unique" ON "prep_progress" USING btree ("student_id","resource_id");--> statement-breakpoint
CREATE UNIQUE INDEX "prep_resources_college_title_unique" ON "prep_resources" USING btree ("college_id","title");