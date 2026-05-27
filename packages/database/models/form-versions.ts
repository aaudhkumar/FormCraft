// packages/db/src/schema/form-versions.ts

import {
  pgTable,
  uuid,
  integer,
  timestamp,
  jsonb,
  text,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { sql } from "drizzle-orm";

import { forms } from "./forms";
import { users } from "./users";

export const formVersions = pgTable(
  "form_versions",
  {
    /**
     * PRIMARY KEY
     */
    id: uuid("id")
      .default(sql`gen_random_uuid()`)
      .primaryKey(),

    /**
     * PARENT FORM
     */
    formId: uuid("form_id")
      .notNull()
      .references(() => forms.id, {
        onDelete: "cascade",
      }),

    /**
     * VERSION NUMBER
     */
    versionNumber: integer("version_number").notNull(),

    /**
     * IMMUTABLE SCHEMA SNAPSHOT
     */
    schemaSnapshot: jsonb("schema_snapshot")
      .$type<{
        form?: Record<string, unknown>;
        fields?: unknown[];
        pages: Array<{
          id: string;
          title: string;
          fields: Array<{
            id: string;
            type: string;
            label: string;
            required?: boolean;
          }>;
        }>;
      }>()
      .notNull(),

    /**
     * OPTIONAL CHANGE DESCRIPTION
     */
    changeNote: text("change_note"),

    /**
     * VERSION CREATOR
     */
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
    }),

    /**
     * TIMESTAMP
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
     * FORM VERSION LOOKUPS
     */
    formIdIndex: index("form_versions_form_id_idx").on(table.formId),

    /**
     * VERSION SORTING
     */
    versionNumberIndex: index("form_versions_version_number_idx").on(table.versionNumber),

    /**
     * PREVENT DUPLICATE VERSION NUMBERS
     */
    formVersionUniqueIndex: uniqueIndex("form_versions_form_version_unique").on(
      table.formId,
      table.versionNumber,
    ),
  }),
);

/**
 * TYPES
 */

export type FormVersion = typeof formVersions.$inferSelect;

export type NewFormVersion = typeof formVersions.$inferInsert;
