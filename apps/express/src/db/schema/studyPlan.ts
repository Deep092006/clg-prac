// ai study plan: one plan per student per target, days with tasks
import {
  pgTable,
  uuid,
  varchar,
  integer,
  boolean,
  date,
  timestamp,
  check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { uuidv7 } from "uuidv7";
import { users } from "./auth.js";
import { drives } from "./drives.js";
import { prepResources } from "./prepare.js";

export const studyPlans = pgTable(
  "study_plans",
  {
    id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
    studentId: uuid("student_id")
      .notNull()
      .references(() => users.id),
    // null drive means general placement prep
    driveId: uuid("drive_id").references(() => drives.id),
    title: varchar("title", { length: 160 }).notNull(),
    hoursPerDay: integer("hours_per_day").notNull(),
    startDate: date("start_date").notNull(),
    status: varchar("status", { length: 12 }).notNull().default("ACTIVE"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    check("study_plans_status_check", sql`${t.status} in ('ACTIVE','ARCHIVED')`),
  ],
);

export const studyPlanDays = pgTable("study_plan_days", {
  id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
  planId: uuid("plan_id")
    .notNull()
    .references(() => studyPlans.id),
  dayNumber: integer("day_number").notNull(),
  date: date("date").notNull(),
  focus: varchar("focus", { length: 160 }).notNull(),
});

export const studyPlanTasks = pgTable("study_plan_tasks", {
  id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
  dayId: uuid("day_id")
    .notNull()
    .references(() => studyPlanDays.id),
  title: varchar("title", { length: 200 }).notNull(),
  // task points at a real library resource when one fits
  resourceId: uuid("resource_id").references(() => prepResources.id),
  minutes: integer("minutes").notNull().default(30),
  done: boolean("done").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
});
