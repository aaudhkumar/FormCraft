// packages/db/src/schema/form-pages.ts

import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  timestamp,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { sql } from "drizzle-orm";

import { forms } from "./forms";

export const formPages = pgTable(
  "form_pages",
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
     * PAGE TITLE
     */
    title: varchar("title", {
      length: 255,
    }).notNull(),

    /**
     * OPTIONAL DESCRIPTION
     */
    description: text("description"),

    /**
     * PAGE ORDER
     */
    pageOrder: integer("page_order").notNull(),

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
  },
  (table) => ({
    /**
     * FORM PAGE LOOKUPS
     */
    formIdIndex: index("form_pages_form_id_idx").on(table.formId),

    /**
     * PAGE ORDERING
     */
    pageOrderIndex: index("form_pages_page_order_idx").on(table.pageOrder),

    /**
     * PREVENT DUPLICATE PAGE ORDER
     * WITHIN SAME FORM
     */
    formOrderUniqueIndex: uniqueIndex("form_pages_form_order_unique").on(
      table.formId,
      table.pageOrder,
    ),
  }),
);

/**
 * TYPES
 */

export type FormPage = typeof formPages.$inferSelect;

export type NewFormPage = typeof formPages.$inferInsert;
