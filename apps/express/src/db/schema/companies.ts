// companies that come to a college for placements
import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  boolean,
  uniqueIndex,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
import { uuidv7 } from "uuidv7";
import { colleges, users } from "./auth.js";

export const companies = pgTable(
  "companies",
  {
    id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
    collegeId: uuid("college_id")
      .notNull()
      .references(() => colleges.id),
    name: varchar("name", { length: 200 }).notNull(),
    website: varchar("website", { length: 300 }),
    sector: varchar("sector", { length: 100 }),
    isActive: boolean("is_active").notNull().default(true),
    createdBy: uuid("created_by")
      .notNull()
      .references((): AnyPgColumn => users.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    // one company name once per college
    uniqueIndex("companies_college_name_unique").on(t.collegeId, t.name),
  ],
);
