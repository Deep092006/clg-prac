// master lists the department manages: batches and skills
// (departments live in auth.ts, they are the branch list)
import {
  pgTable,
  uuid,
  varchar,
  integer,
  boolean,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { uuidv7 } from "uuidv7";
import { colleges } from "./auth.js";

// graduation batches like 2027, 2028
export const batches = pgTable("batches", {
  id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
  collegeId: uuid("college_id")
    .notNull()
    .references(() => colleges.id),
  name: varchar("name", { length: 50 }).notNull(),
  graduationYear: integer("graduation_year").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

// skills students pick from, like React or SQL
export const skills = pgTable(
  "skills",
  {
    id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
    collegeId: uuid("college_id")
      .notNull()
      .references(() => colleges.id),
    name: varchar("name", { length: 100 }).notNull(),
    category: varchar("category", { length: 50 }),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    uniqueIndex("skills_college_name_unique").on(t.collegeId, t.name),
  ],
);
