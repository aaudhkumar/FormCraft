// packages/db/src/schema/api-keys.ts

import { pgTable, uuid, text, varchar, timestamp, index, uniqueIndex } from "drizzle-orm/pg-core";

import { sql } from "drizzle-orm";

import { users } from "./users";

export const apiKeys = pgTable(
  "api_keys",
  {
    /**
     * PRIMARY KEY
     */
    id: uuid("id")
      .default(sql`gen_random_uuid()`)
      .primaryKey(),

    /**
     * OWNER
     */
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, {
        onDelete: "cascade",
      }),

    /**
     * HASHED API KEY
     */
    keyHash: text("key_hash").notNull(),

    /**
     * USER LABEL
     */
    label: varchar("label", {
      length: 120,
    }).notNull(),

    /**
     * LAST USAGE
     */
    lastUsedAt: timestamp("last_used_at", {
      withTimezone: true,
      mode: "date",
    }),

    /**
     * EXPIRATION
     */
    expiresAt: timestamp("expires_at", {
      withTimezone: true,
      mode: "date",
    }),

    /**
     * CREATED TIMESTAMP
     */
    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "date",
    })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    /**
     * USER DASHBOARD LOOKUPS
     */
    userIdIndex: index("api_keys_user_id_idx").on(table.userId),

    /**
     * AUTHENTICATION LOOKUPS
     */
    keyHashUniqueIndex: uniqueIndex("api_keys_key_hash_unique").on(table.keyHash),

    /**
     * EXPIRATION CLEANUPS
     */
    expiresAtIndex: index("api_keys_expires_at_idx").on(table.expiresAt),

    /**
     * USAGE ANALYTICS
     */
    lastUsedIndex: index("api_keys_last_used_idx").on(table.lastUsedAt),
  }),
);

/**
 * TYPES
 */

export type ApiKey = typeof apiKeys.$inferSelect;

export type NewApiKey = typeof apiKeys.$inferInsert;
