import {
  pgTable,
  uuid,
  text,
  varchar,
  boolean,
  timestamp,
  uniqueIndex,
  index,
  customType,
} from "drizzle-orm/pg-core";

import { sql } from "drizzle-orm";

import { users } from "./users";

const inet = customType<{ data: string }>({
  dataType() {
    return "inet";
  },
});

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id")
      .default(sql`gen_random_uuid()`)
      .primaryKey(),

    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, {
        onDelete: "cascade",
      }),

    token: text("token_hash").notNull(),

    ipAddress: inet("ip_address"),

    userAgent: text("user_agent"),

    deviceName: varchar("device_name", {
      length: 120,
    }),

    isRevoked: boolean("is_revoked").notNull().default(false),

    expiresAt: timestamp("expires_at", {
      withTimezone: true,
      mode: "date",
    }).notNull(),

    lastUsedAt: timestamp("last_used_at", {
      withTimezone: true,
      mode: "date",
    }),

    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "date",
    })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    tokenUniqueIndex: uniqueIndex("sessions_token_hash_unique").on(table.token),

    userIdIndex: index("sessions_user_id_idx").on(table.userId),

    expiresAtIndex: index("sessions_expires_at_idx").on(table.expiresAt),

    revokedIndex: index("sessions_revoked_idx").on(table.isRevoked),
  }),
);

export type Session = typeof sessions.$inferSelect;

export type NewSession = typeof sessions.$inferInsert;
