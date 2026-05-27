// packages/db/src/schema/forms.ts

import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  integer,
  timestamp,
  jsonb,
  pgEnum,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { sql } from "drizzle-orm";

import { users } from "./users";
import { formThemes } from "./form-themes";

/**
 * ENUMS
 */

export const formStatusEnum = pgEnum("form_status", [
  "draft",
  "published",
  "archived",
  "suspended",
]);

export const formVisibilityEnum = pgEnum("form_visibility", ["public", "unlisted", "private"]);

/**
 * FORMS TABLE
 */

export const forms = pgTable(
  "forms",
  {
    /**
     * PRIMARY KEY
     */
    id: uuid("id")
      .default(sql`gen_random_uuid()`)
      .primaryKey(),

    /**
     * FORM OWNER
     */
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, {
        onDelete: "cascade",
      }),

    /**
     * ACTIVE VERSION
     * (linked later to form_versions)
     */
    currentVersionId: uuid("current_version_id"),

    /**
     * THEME LINK
     */
    themeId: uuid("theme_id").references(() => formThemes.id, {
      onDelete: "set null",
    }),

    /**
     * BASIC INFO
     */
    title: varchar("title", {
      length: 255,
    }).notNull(),

    description: text("description"),

    /**
     * PUBLIC URL
     * Example:
     * /f/startup-feedback
     */
    slug: varchar("slug", {
      length: 160,
    }).notNull(),

    /**
     * FORM LIFECYCLE
     */
    status: formStatusEnum("status").notNull().default("draft"),

    /**
     * PUBLIC DISCOVERABILITY
     */
    visibility: formVisibilityEnum("visibility").notNull().default("private"),

    /**
     * PASSWORD PROTECTION
     */
    passwordHash: text("password_hash"),

    /**
     * EXPIRATION SUPPORT
     */
    expiresAt: timestamp("expires_at", {
      withTimezone: true,
      mode: "date",
    }),

    /**
     * RESPONSE LIMITING
     */
    responseLimit: integer("response_limit"),

    /**
     * DENORMALIZED COUNTER
     */
    responseCount: integer("response_count").notNull().default(0),

    /**
     * SETTINGS
     */
    allowMultipleSubmissions: boolean("allow_multiple_submissions").notNull().default(true),

    collectEmail: boolean("collect_email").notNull().default(false),

    showProgressBar: boolean("show_progress_bar").notNull().default(true),

    /**
     * EXTENSIBLE FORM CONFIG
     * JSONB keeps hackathon/bonus features evolvable without repeated
     * destructive migrations for every new builder setting.
     */
    settingsConfig: jsonb("settings_config").$type<Record<string, unknown>>().notNull().default({}),

    themeConfig: jsonb("theme_config").$type<Record<string, unknown>>().notNull().default({}),

    publicMetadata: jsonb("public_metadata").$type<Record<string, unknown>>().notNull().default({}),

    responseConfig: jsonb("response_config").$type<Record<string, unknown>>().notNull().default({}),

    securityConfig: jsonb("security_config").$type<Record<string, unknown>>().notNull().default({}),

    /**
     * TEMPLATE SYSTEM
     */
    isTemplate: boolean("is_template").notNull().default(false),

    /**
     * FEATURED SORTING
     */
    featuredRank: integer("featured_rank"),

    /**
     * PUBLISHING
     */
    publishedAt: timestamp("published_at", {
      withTimezone: true,
      mode: "date",
    }),

    archivedAt: timestamp("archived_at", {
      withTimezone: true,
      mode: "date",
    }),

    /**
     * TIMESTAMPS
     */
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

    /**
     * SOFT DELETE
     */
    deletedAt: timestamp("deleted_at", {
      withTimezone: true,
      mode: "date",
    }),
  },
  (table) => ({
    /**
     * UNIQUE SLUG
     */
    slugUniqueIndex: uniqueIndex("forms_slug_unique").on(table.slug),

    /**
     * DASHBOARD QUERIES
     */
    ownerIdIndex: index("forms_owner_id_idx").on(table.ownerId),

    /**
     * PUBLIC FORM LOOKUP
     */
    statusVisibilityIndex: index("forms_status_visibility_idx").on(table.status, table.visibility),

    /**
     * FEATURED FORMS
     */
    featuredRankIndex: index("forms_featured_rank_idx").on(table.featuredRank),

    /**
     * TEMPLATE FILTERING
     */
    templateIndex: index("forms_is_template_idx").on(table.isTemplate),

    /**
     * SOFT DELETE FILTERING
     */
    deletedAtIndex: index("forms_deleted_at_idx").on(table.deletedAt),

    /**
     * EXPIRATION JOBS
     */
    expiresAtIndex: index("forms_expires_at_idx").on(table.expiresAt),

    /**
     * PUBLISH DATE SORTING
     */
    publishedAtIndex: index("forms_published_at_idx").on(table.publishedAt),
  }),
);

/**
 * TYPES
 */

export type Form = typeof forms.$inferSelect;

export type NewForm = typeof forms.$inferInsert;
