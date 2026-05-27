// packages/db/src/schema/tags.ts

import { pgTable, uuid, varchar, timestamp, uniqueIndex, index } from "drizzle-orm/pg-core";

import { sql } from "drizzle-orm";

export const tags = pgTable(
  "tags",
  {
    id: uuid("id")
      .default(sql`gen_random_uuid()`)
      .primaryKey(),

    /**
     * Human-readable tag
     * Example:
     * anime
     * gaming
     * startup
     */
    name: varchar("name", { length: 80 }).notNull(),

    /**
     * SEO-friendly URL slug
     * Example:
     * anime
     * gaming-surveys
     */
    slug: varchar("slug", { length: 100 }).notNull(),

    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "date",
    })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    /**
     * Prevent duplicate tags
     */
    nameUniqueIndex: uniqueIndex("tags_name_unique").on(table.name),

    /**
     * Prevent duplicate slugs
     */
    slugUniqueIndex: uniqueIndex("tags_slug_unique").on(table.slug),

    /**
     * Optimize search/filtering
     */
    nameIndex: index("tags_name_idx").on(table.name),
  }),
);

/**
 * TYPES
 */

export type Tag = typeof tags.$inferSelect;
export type NewTag = typeof tags.$inferInsert;
