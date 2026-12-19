// student profile tables
import {
  pgTable,
  uuid,
  varchar,
  text,
  numeric,
  smallint,
  boolean,
  timestamp,
  check,
  uniqueIndex,
  primaryKey,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { uuidv7 } from "uuidv7";
import { colleges, users, departments } from "./auth.js";
import { batches, skills } from "./masters.js";

// one profile per student, created empty at otp verify
export const studentProfiles = pgTable(
  "student_profiles",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => users.id),
    collegeId: uuid("college_id")
      .notNull()
      .references(() => colleges.id),
    rollNumber: varchar("roll_number", { length: 30 }),
    phone: varchar("phone", { length: 20 }),
    departmentId: uuid("department_id").references(() => departments.id),
    batchId: uuid("batch_id").references(() => batches.id),
    section: varchar("section", { length: 10 }),
    gender: varchar("gender", { length: 10 }),
    currentSemester: smallint("current_semester"),
    cgpa: numeric("cgpa", { precision: 4, scale: 2 }),
    activeBacklogs: smallint("active_backlogs"),
    tenthPercent: numeric("tenth_percent", { precision: 5, scale: 2 }),
    twelfthPercent: numeric("twelfth_percent", { precision: 5, scale: 2 }),
    diplomaPercent: numeric("diploma_percent", { precision: 5, scale: 2 }),
    gapYears: smallint("gap_years"),
    githubUrl: varchar("github_url", { length: 300 }),
    linkedinUrl: varchar("linkedin_url", { length: 300 }),
    portfolioUrl: varchar("portfolio_url", { length: 300 }),
    placementOptOut: boolean("placement_opt_out").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("student_profiles_college_roll_unique").on(
      t.collegeId,
      t.rollNumber,
    ),
    check(
      "student_profiles_gender_check",
      sql`${t.gender} is null or ${t.gender} in ('MALE','FEMALE','OTHER')`,
    ),
    check(
      "student_profiles_semester_check",
      sql`${t.currentSemester} is null or (${t.currentSemester} >= 1 and ${t.currentSemester} <= 8)`,
    ),
    check(
      "student_profiles_cgpa_check",
      sql`${t.cgpa} is null or (${t.cgpa} >= 0 and ${t.cgpa} <= 10)`,
    ),
  ],
);

// verification state per academic field, dept queue reads this later
export const profileFieldVerifications = pgTable(
  "profile_field_verifications",
  {
    id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
    collegeId: uuid("college_id")
      .notNull()
      .references(() => colleges.id),
    studentId: uuid("student_id")
      .notNull()
      .references(() => users.id),
    fieldKey: varchar("field_key", { length: 30 }).notNull(),
    status: varchar("status", { length: 20 }).notNull().default("UNVERIFIED"),
    rejectionReason: varchar("rejection_reason", { length: 300 }),
    reviewedBy: uuid("reviewed_by").references(() => users.id),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("profile_field_verifications_student_field_unique").on(
      t.studentId,
      t.fieldKey,
    ),
    check(
      "profile_field_verifications_field_check",
      sql`${t.fieldKey} in ('CGPA','ACTIVE_BACKLOGS','TENTH_PERCENT','TWELFTH_PERCENT','DIPLOMA_PERCENT','GAP_YEARS')`,
    ),
    check(
      "profile_field_verifications_status_check",
      sql`${t.status} in ('UNVERIFIED','VERIFIED','REJECTED')`,
    ),
  ],
);

// skills a student picked
export const studentSkills = pgTable(
  "student_skills",
  {
    studentId: uuid("student_id")
      .notNull()
      .references(() => users.id),
    skillId: uuid("skill_id")
      .notNull()
      .references(() => skills.id),
    collegeId: uuid("college_id")
      .notNull()
      .references(() => colleges.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [primaryKey({ columns: [t.studentId, t.skillId] })],
);
