// packages/db/src/schema/form-fields.ts

import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  pgEnum,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { sql } from "drizzle-orm";

import { forms } from "./forms";
import { formPages } from "./form-pages";

/**
 * FIELD TYPE ENUM
 */

export const fieldTypeEnum = pgEnum("field_type", [
  "short_text",
  "long_text",
  "email",
  "number",
  "single_select",
  "multi_select",
  "checkbox",
  "rating",
  "date",
  "phone",
  "url",
  "file_upload",
  "dropdown",
  "password",
  "heading",
  "divider",
  "description",
]);

export const formFields = pgTable(
  "form_fields",
  {
    /**
     * PRIMARY KEY
     */
    id: uuid("id")
      .default(sql`gen_random_uuid()`)
      .primaryKey(),

    /**
     * RELATIONS
     */
    formId: uuid("form_id")
      .notNull()
      .references(() => forms.id, {
        onDelete: "cascade",
      }),

    pageId: uuid("page_id").references(() => formPages.id, {
      onDelete: "set null",
    }),

    /**
     * STABLE IDENTIFIER
     */
    fieldKey: varchar("field_key", {
      length: 120,
    }).notNull(),

    /**
     * UI CONTENT
     */
    label: varchar("label", {
      length: 255,
    }).notNull(),

    description: text("description"),

    placeholder: text("placeholder"),

    /**
     * FIELD TYPE
     */
    fieldType: fieldTypeEnum("field_type").notNull(),

    /**
     * ORDERING
     */
    fieldOrder: integer("field_order").notNull(),

    /**
     * VALIDATION
     */
    isRequired: boolean("is_required").notNull().default(false),

    validationRules: jsonb("validation_rules"),

    /**
     * UI CONFIGURATION
     */
    uiConfig: jsonb("ui_config"),

    /**
     * CONDITIONAL LOGIC
     */
    conditionalConfig: jsonb("conditional_config"),

    /**
     * PREFILLED VALUE
     */
    defaultValue: jsonb("default_value"),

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
     * FORM LOOKUPS
     */
    formIdIndex: index("form_fields_form_id_idx").on(table.formId),

    /**
     * PAGE LOOKUPS
     */
    pageIdIndex: index("form_fields_page_id_idx").on(table.pageId),

    /**
     * RENDER ORDERING
     */
    formOrderIndex: index("form_fields_form_order_idx").on(table.formId, table.fieldOrder),

    /**
     * UNIQUE FIELD KEYS
     */
    formFieldKeyUniqueIndex: uniqueIndex("form_fields_form_key_unique").on(
      table.formId,
      table.fieldKey,
    ),
  }),
);

/**
 * TYPES
 */

export type FormField = typeof formFields.$inferSelect;

export type NewFormField = typeof formFields.$inferInsert;
