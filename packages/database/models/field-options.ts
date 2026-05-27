// packages/db/src/schema/field-options.ts

import {
  pgTable,
  uuid,
  varchar,
  integer,
  timestamp,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { sql } from "drizzle-orm";

import { formFields } from "./form-fields";

export const fieldOptions = pgTable(
  "field_options",
  {
    /**
     * PRIMARY KEY
     */
    id: uuid("id")
      .default(sql`gen_random_uuid()`)
      .primaryKey(),

    /**
     * PARENT FIELD
     */
    fieldId: uuid("field_id")
      .notNull()
      .references(() => formFields.id, {
        onDelete: "cascade",
      }),

    /**
     * USER-VISIBLE LABEL
     */
    label: varchar("label", {
      length: 255,
    }).notNull(),

    /**
     * MACHINE VALUE
     */
    value: varchar("value", {
      length: 255,
    }).notNull(),

    /**
     * DISPLAY ORDER
     */
    optionOrder: integer("option_order").notNull(),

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
     * FIELD LOOKUPS
     */
    fieldIdIndex: index("field_options_field_id_idx").on(table.fieldId),

    /**
     * ORDERED OPTION RENDERING
     */
    fieldOrderIndex: index("field_options_field_order_idx").on(table.fieldId, table.optionOrder),

    /**
     * PREVENT DUPLICATE ORDERING
     */
    fieldOrderUniqueIndex: uniqueIndex("field_options_field_order_unique").on(
      table.fieldId,
      table.optionOrder,
    ),

    /**
     * PREVENT DUPLICATE VALUES
     */
    fieldValueUniqueIndex: uniqueIndex("field_options_field_value_unique").on(
      table.fieldId,
      table.value,
    ),
  }),
);

/**
 * TYPES
 */

export type FieldOption = typeof fieldOptions.$inferSelect;

export type NewFieldOption = typeof fieldOptions.$inferInsert;
