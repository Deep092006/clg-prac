// files, resumes, applications, events, notifications
import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  check,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { uuidv7 } from "uuidv7";
import { colleges, users } from "./auth.js";
import { drives } from "./drives.js";

// uploaded files, bytes live on local disk for now
export const files = pgTable(
  "files",
  {
    id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
    collegeId: uuid("college_id")
      .notNull()
      .references(() => colleges.id),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id),
    purpose: varchar("purpose", { length: 30 }).notNull(),
    originalName: varchar("original_name", { length: 300 }).notNull(),
    storedName: varchar("stored_name", { length: 300 }).notNull(),
    mimeType: varchar("mime_type", { length: 100 }).notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    check("files_purpose_check", sql`${t.purpose} in ('RESUME')`),
  ],
);

// student resumes, one active at a time
export const resumes = pgTable("resumes", {
  id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
  studentId: uuid("student_id")
    .notNull()
    .references(() => users.id),
  fileId: uuid("file_id")
    .notNull()
    .references(() => files.id),
  isActive: boolean("is_active").notNull().default(true),
  parsedText: text("parsed_text"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

// one application per student per drive
export const applications = pgTable(
  "applications",
  {
    id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
    collegeId: uuid("college_id")
      .notNull()
      .references(() => colleges.id),
    driveId: uuid("drive_id")
      .notNull()
      .references(() => drives.id),
    studentId: uuid("student_id")
      .notNull()
      .references(() => users.id),
    status: varchar("status", { length: 20 }).notNull().default("APPLIED"),
    profileSnapshot: jsonb("profile_snapshot").notNull(),
    resumeFileId: uuid("resume_file_id").references(() => files.id),
    // resume frozen at shortlist time, company sees this one
    frozenResumeFileId: uuid("frozen_resume_file_id").references(() => files.id),
    // set when drive eligibility changed and student no longer qualifies
    flag: varchar("flag", { length: 30 }),
    appliedAt: timestamp("applied_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("applications_drive_student_unique").on(t.driveId, t.studentId),
    // my applications + home counts, newest first
    index("applications_student_applied_idx").on(t.studentId, t.appliedAt),
    // drive applicants by stage for dept/company
    index("applications_drive_status_idx").on(t.driveId, t.status),
    check(
      "applications_status_check",
      sql`${t.status} in ('APPLIED','SHORTLISTED','REJECTED','IN_ROUNDS','OFFERED','ACCEPTED','DECLINED','WITHDRAWN')`,
    ),
  ],
);

// timeline of an application
export const applicationEvents = pgTable("application_events", {
  id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
  applicationId: uuid("application_id")
    .notNull()
    .references(() => applications.id),
  type: varchar("type", { length: 40 }).notNull(),
  note: varchar("note", { length: 500 }),
  actorId: uuid("actor_id").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

// in-app notifications
export const notifications = pgTable(
  "notifications",
  {
  id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  type: varchar("type", { length: 40 }).notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  body: varchar("body", { length: 500 }),
  isRead: boolean("is_read").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    // bell list + unread count
    index("notifications_user_read_created_idx").on(t.userId, t.isRead, t.createdAt),
  ],
);
