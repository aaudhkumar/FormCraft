// packages/db/src/schema/form-themes.ts

import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  integer,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

import { sql } from "drizzle-orm";

import { users } from "./users";

export const formThemes = pgTable(
  "form_themes",
  {
    id: uuid("id")
      .default(sql`gen_random_uuid()`)
      .primaryKey(),

    /**
     * Theme creator
     * Nullable because public system themes
     * may exist without a creator.
     */
    creatorId: uuid("creator_id").references(() => users.id, {
      onDelete: "set null",
    }),

    /**
     * Display name
     */
    name: varchar("name", {
      length: 120,
    }).notNull(),

    /**
     * SEO/public URL slug
     */
    slug: varchar("slug", {
      length: 150,
    }),

    /**
     * anime, gaming, startup, etc.
     */
    category: varchar("category", {
      length: 80,
    }),

    description: text("description"),

    /**
     * Thumbnail/preview image
     */
    previewImageUrl: text("preview_image_url"),

    /**
     * Dynamic theme configuration
     */
    themeConfig: jsonb("theme_config")
      .$type<{
        colors?: {
          primary?: string;
          background?: string;
          text?: string;
        };

        typography?: {
          fontFamily?: string;
          headingWeight?: number;
        };

        button?: {
          radius?: string;
        };

        layout?: {
          maxWidth?: string;
        };
      }>()
      .notNull(),

    /**
     * Public gallery visibility
     */
    isPublic: boolean("is_public").notNull().default(false),

    /**
     * Popularity tracking
     */
    usageCount: integer("usage_count").notNull().default(0),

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
  },
  (table) => ({
    /**
     * Public slug uniqueness
     */
    slugUniqueIndex: uniqueIndex("form_themes_slug_unique").on(table.slug),

    /**
     * Public gallery filtering
     */
    categoryIndex: index("form_themes_category_idx").on(table.category),

    /**
     * Public theme discovery
     */
    publicIndex: index("form_themes_public_idx").on(table.isPublic),

    /**
     * Trending/popular themes
     */
    usageIndex: index("form_themes_usage_count_idx").on(table.usageCount),
  }),
);

/**
 * TYPES
 */

export type FormTheme = typeof formThemes.$inferSelect;

export type NewFormTheme = typeof formThemes.$inferInsert;
