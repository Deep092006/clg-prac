// auth tables: colleges, users, otp codes
import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  boolean,
  integer,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { uuidv7 } from "uuidv7";

// one college = one tenant, every user belongs to a college
export const colleges = pgTable("colleges", {
  id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
  name: varchar("name", { length: 200 }).notNull(),
  code: varchar("code", { length: 20 }).notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

// departments inside a college, students belong to one department
export const departments = pgTable(
  "departments",
  {
    id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
    collegeId: uuid("college_id")
      .notNull()
      .references(() => colleges.id),
    name: varchar("name", { length: 200 }).notNull(),
    code: varchar("code", { length: 20 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    // department code is unique inside one college
    uniqueIndex("departments_college_code_unique").on(t.collegeId, t.code),
  ],
);

// only 3 roles in the whole product
export const userRole = pgEnum("user_role", [
  "STUDENT",
  "COLLEGE_DEPARTMENT",
  "COMPANY",
]);

export const userStatus = pgEnum("user_status", [
  "PENDING_VERIFICATION",
  "ACTIVE",
  "DISABLED",
]);

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
    collegeId: uuid("college_id")
      .notNull()
      .references(() => colleges.id),
    email: varchar("email", { length: 200 }).notNull(),

    // password hash goes to db, never the real password
    passwordHash: varchar("password_hash", { length: 200 }).notNull(),
    fullName: varchar("full_name", { length: 200 }).notNull().default(""),
    role: userRole("role").notNull(),
    status: userStatus("status").notNull().default("PENDING_VERIFICATION"),
    emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),

    // imported users get a temp password, first login forces a change
    mustChangePassword: boolean("must_change_password")
      .notNull()
      .default(false),

    // login lockout: too many wrong passwords locks the account for a bit
    failedLoginCount: integer("failed_login_count").notNull().default(0),
    lockedUntil: timestamp("locked_until", { withTimezone: true }),

    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    // same email can exist in two colleges, never twice in one college
    uniqueIndex("users_college_email_unique").on(t.collegeId, t.email),
  ],
);

// email verification codes, only the hash is stored
export const otpCodes = pgTable("otp_codes", {
  id: uuid("id").primaryKey().$defaultFn(() => uuidv7()),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  codeHash: varchar("code_hash", { length: 200 }).notNull(),
  purpose: varchar("purpose", { length: 30 }).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  attempts: integer("attempts").notNull().default(0),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
