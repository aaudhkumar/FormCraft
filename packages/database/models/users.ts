import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  timestamp,
  pgEnum,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { sql } from "drizzle-orm";

// ENUMS

export const userRoleEnum = pgEnum("user_role", ["creator", "admin", "moderator"]);

// TABLE

export const users = pgTable(
  "users",
  {
    id: uuid("id")
      .default(sql`gen_random_uuid()`)
      .primaryKey(),

    name: varchar("name", { length: 120 }).notNull(),

    email: text("email").notNull().$type<string>(),

    //! Remember to use argon2 for hashing the password not bcrypt .
    passwordHash: text("password_hash"),

    avatarUrl: text("avatar_url"),

    role: userRoleEnum("role").notNull().default("creator"),

    emailVerified: boolean("email_verified").notNull().default(false),

    isActive: boolean("is_active").notNull().default(true),

    timezone: varchar("timezone", { length: 80 }).notNull().default("UTC"),

    // Email verification
    verificationToken: text("verification_token"),
    verificationExpiresAt: timestamp("verification_expires_at", {
      withTimezone: true,
    }),

    // Password reset
    passwordResetToken: text("password_reset_token"),
    passwordResetExpiresAt: timestamp("password_reset_expires_at", {
      withTimezone: true,
    }),

    lastLoginAt: timestamp("last_login_at", {
      withTimezone: true,
      mode: "date",
    }),

    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "date",
    })
      .defaultNow()
      .notNull(),

    updatedAt: timestamp("updated_at", {
      withTimezone: true,
      mode: "date",
    })
      .defaultNow()
      .notNull(),

    deletedAt: timestamp("deleted_at", {
      withTimezone: true,
      mode: "date",
    }),
  },
  (table) => {
    return {
      emailUniqueIndex: uniqueIndex("users_email_unique").on(table.email),

      roleIndex: index("users_role_idx").on(table.role),

      createdAtIndex: index("users_created_at_idx").on(table.createdAt),

      activeUsersIndex: index("users_active_idx").on(table.isActive),
    };
  },
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
