// bulk import tables: one job per uploaded file, one row per file line
import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  jsonb,
  timestamp,
  check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { uuidv7 } from "uuidv7";
import { colleges, users } from "./auth.js";
import { rounds } from "./operations.js";

// one uploaded file
export const importJobs = pgTable(
  "import_jobs",
  {
    id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
    collegeId: uuid("college_id")
      .notNull()
      .references(() => colleges.id),
    type: varchar("type", { length: 20 }).notNull(),
    roundId: uuid("round_id").references(() => rounds.id),
    status: varchar("status", { length: 15 }).notNull().default("PREVIEW"),
    fileName: varchar("file_name", { length: 255 }),
    credentialsDownloadedAt: timestamp("credentials_downloaded_at", {
      withTimezone: true,
    }),
    credentialsFile: varchar("credentials_file", { length: 255 }),
    createdBy: uuid("created_by").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
  },
  (t) => [
    check(
      "import_jobs_type_check",
      sql`${t.type} in ('STUDENTS','ROUND_RESULTS')`,
    ),
    check(
      "import_jobs_status_check",
      sql`${t.status} in ('PREVIEW','CONFIRMED')`,
    ),
  ],
);

// one line from the file, with its validation result
export const importJobRows = pgTable(
  "import_job_rows",
  {
    id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
    jobId: uuid("job_id")
      .notNull()
      .references(() => importJobs.id),
    rowNumber: integer("row_number").notNull(),
    data: jsonb("data").notNull(),
    status: varchar("status", { length: 15 }).notNull(),
    message: text("message"),
    createdUserId: uuid("created_user_id").references(() => users.id),
  },
  (t) => [
    check(
      "import_job_rows_status_check",
      sql`${t.status} in ('VALID','DUPLICATE','ERROR','IMPORTED')`,
    ),
  ],
);
