// prepare hub: resource library + student progress
import {
  pgTable,
  uuid,
  varchar,
  integer,
  boolean,
  timestamp,
  uniqueIndex,
  check,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { uuidv7 } from "uuidv7";
import { colleges, users } from "./auth.js";
import { skills } from "./masters.js";
import { companies } from "./companies.js";

// one prep resource in one college library
export const prepResources = pgTable(
  "prep_resources",
  {
    id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
    collegeId: uuid("college_id")
      .notNull()
      .references(() => colleges.id),
    title: varchar("title", { length: 160 }).notNull(),
    url: varchar("url", { length: 500 }).notNull(),
    description: varchar("description", { length: 300 }),
    category: varchar("category", { length: 20 }).notNull(),
    type: varchar("type", { length: 15 }).notNull(),
    difficulty: varchar("difficulty", { length: 15 }).notNull(),
    // skill tag links the resource to a skill gap card
    skillId: uuid("skill_id").references(() => skills.id),
    // company tag puts the resource in that company prep pack
    companyId: uuid("company_id").references(() => companies.id),
    isFree: boolean("is_free").notNull().default(true),
    isActive: boolean("is_active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdBy: uuid("created_by").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("prep_resources_college_title_unique").on(t.collegeId, t.title),
    // library list: active resources by category in display order
    index("prep_resources_college_active_category_idx").on(t.collegeId, t.isActive, t.category, t.sortOrder),
    index("prep_resources_skill_idx").on(t.skillId),
    index("prep_resources_company_idx").on(t.companyId),
    check(
      "prep_resources_category_check",
      sql`${t.category} in ('DSA','APTITUDE','CORE_CS','SQL','WEB','SYSTEM_DESIGN','HR','COMPANY')`,
    ),
    check(
      "prep_resources_type_check",
      sql`${t.type} in ('WEBSITE','VIDEO','PRACTICE','ARTICLE','PDF')`,
    ),
    check(
      "prep_resources_difficulty_check",
      sql`${t.difficulty} in ('BEGINNER','INTERMEDIATE','ADVANCED')`,
    ),
  ],
);

// one student progress row per resource
export const prepProgress = pgTable(
  "prep_progress",
  {
    id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
    studentId: uuid("student_id")
      .notNull()
      .references(() => users.id),
    resourceId: uuid("resource_id")
      .notNull()
      .references(() => prepResources.id),
    status: varchar("status", { length: 10 }).notNull().default("TODO"),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("prep_progress_student_resource_unique").on(
      t.studentId,
      t.resourceId,
    ),
    check("prep_progress_status_check", sql`${t.status} in ('TODO','DONE')`),
  ],
);
