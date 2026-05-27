// packages/db/src/schema/form-tags.ts

import { pgTable, uuid, primaryKey, timestamp, index } from "drizzle-orm/pg-core";

import { forms } from "./forms";
import { tags } from "./tags";

export const formTags = pgTable(
  "form_tags",
  {
    formId: uuid("form_id")
      .notNull()
      .references(() => forms.id, {
        onDelete: "cascade",
      }),

    tagId: uuid("tag_id")
      .notNull()
      .references(() => tags.id, {
        onDelete: "cascade",
      }),

    createdAt: timestamp("created_at", {
      withTimezone: true,
      mode: "date",
    })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    /**
     * Composite Primary Key
     * Prevents duplicate mappings
     */
    pk: primaryKey({
      columns: [table.formId, table.tagId],
    }),

    /**
     * Fast tag lookups
     */
    tagIdIndex: index("form_tags_tag_id_idx").on(table.tagId),

    /**
     * Fast form lookups
     */
    formIdIndex: index("form_tags_form_id_idx").on(table.formId),
  }),
);

/**
 * TYPES
 */

export type FormTag = typeof formTags.$inferSelect;
export type NewFormTag = typeof formTags.$inferInsert;
