// packages/db/src/schema/response-answers.ts

import {
  pgTable,
  uuid,
  text,
  numeric,
  boolean,
  jsonb,
  timestamp,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { sql } from "drizzle-orm";

import { formResponses } from "./form-responses";
import { formFields } from "./form-fields";

export const responseAnswers = pgTable(
  "response_answers",
  {
    /**
     * PRIMARY KEY
     */
    id: uuid("id")
      .default(sql`gen_random_uuid()`)
      .primaryKey(),

    /**
     * PARENT RESPONSE
     */
    responseId: uuid("response_id")
      .notNull()
      .references(() => formResponses.id, {
        onDelete: "cascade",
      }),

    /**
     * FIELD REFERENCE
     */
    fieldId: uuid("field_id")
      .notNull()
      .references(() => formFields.id, {
        onDelete: "cascade",
      }),

    /**
     * TEXT ANSWERS
     */
    answerText: text("answer_text"),

    /**
     * NUMERIC ANSWERS
     */
    answerNumber: numeric("answer_number"),

    /**
     * BOOLEAN ANSWERS
     */
    answerBoolean: boolean("answer_boolean"),

    /**
     * COMPLEX ANSWERS
     * (arrays/files/etc)
     */
    answerJson: jsonb("answer_json"),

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
     * RESPONSE LOOKUPS
     */
    responseIdIndex: index("response_answers_response_id_idx").on(table.responseId),

    /**
     * FIELD ANALYTICS
     */
    fieldIdIndex: index("response_answers_field_id_idx").on(table.fieldId),

    /**
     * ANALYTICS + EXPORTS
     */
    fieldResponseIndex: index("response_answers_field_response_idx").on(
      table.fieldId,
      table.responseId,
    ),

    /**
     * PREVENT DUPLICATE ANSWERS
     */
    uniqueResponseFieldIndex: uniqueIndex("response_answers_unique_answer").on(
      table.responseId,
      table.fieldId,
    ),
  }),
);

/**
 * TYPES
 */

export type ResponseAnswer = typeof responseAnswers.$inferSelect;

export type NewResponseAnswer = typeof responseAnswers.$inferInsert;
