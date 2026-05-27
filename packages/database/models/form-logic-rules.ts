// packages/db/src/schema/form-logic-rules.ts

import { pgTable, uuid, varchar, timestamp, jsonb, pgEnum, index } from "drizzle-orm/pg-core";

import { sql } from "drizzle-orm";

import { forms } from "./forms";
import { formFields } from "./form-fields";
import { formPages } from "./form-pages";

/**
 * LOGIC OPERATORS
 */

export const logicOperatorEnum = pgEnum("logic_operator", [
  "equals",
  "not_equals",
  "contains",
  "greater_than",
  "less_than",
]);

export const formLogicRules = pgTable(
  "form_logic_rules",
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
     * SOURCE FIELD
     * (trigger field)
     */
    sourceFieldId: uuid("source_field_id")
      .notNull()
      .references(() => formFields.id, {
        onDelete: "cascade",
      }),

    /**
     * TARGET FIELD
     * (affected field)
     */
    targetFieldId: uuid("target_field_id").references(() => formFields.id, {
      onDelete: "cascade",
    }),

    /**
     * TARGET PAGE
     * (for page branching)
     */
    targetPageId: uuid("target_page_id").references(() => formPages.id, {
      onDelete: "cascade",
    }),

    /**
     * CONDITION OPERATOR
     */
    operator: logicOperatorEnum("operator").notNull(),

    /**
     * COMPARISON VALUE
     */
    comparisonValue: jsonb("comparison_value").notNull(),

    /**
     * ACTION TO EXECUTE
     */
    actionType: varchar("action_type", {
      length: 50,
    }).notNull(),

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
     * FORM RULE LOOKUPS
     */
    formIdIndex: index("form_logic_rules_form_id_idx").on(table.formId),

    /**
     * RUNTIME EVALUATION
     */
    sourceFieldIndex: index("form_logic_rules_source_field_idx").on(table.sourceFieldId),

    /**
     * DEPENDENCY GRAPH LOOKUPS
     */
    targetFieldIndex: index("form_logic_rules_target_field_idx").on(table.targetFieldId),

    /**
     * PAGE BRANCHING LOOKUPS
     */
    targetPageIndex: index("form_logic_rules_target_page_idx").on(table.targetPageId),
  }),
);

/**
 * TYPES
 */

export type FormLogicRule = typeof formLogicRules.$inferSelect;

export type NewFormLogicRule = typeof formLogicRules.$inferInsert;
