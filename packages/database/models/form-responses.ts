// packages/db/src/schema/form-responses.ts

import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  timestamp,
  pgEnum,
  index,
} from "drizzle-orm/pg-core";

import { sql } from "drizzle-orm";

import { forms } from "./forms";
import { formVersions } from "./form-versions";

/**
 * RESPONSE STATUS ENUM
 */

export const responseStatusEnum = pgEnum("response_status", [
  "started",
  "submitted",
  "abandoned",
  "spam",
]);

export const formResponses = pgTable(
  "form_responses",
  {
    /**
     * PRIMARY KEY
     */
    id: uuid("id")
      .default(sql`gen_random_uuid()`)
      .primaryKey(),

    /**
     * FORM RELATION
     */
    formId: uuid("form_id")
      .notNull()
      .references(() => forms.id, {
        onDelete: "cascade",
      }),

    /**
     * FORM VERSION SNAPSHOT
     */
    formVersionId: uuid("form_version_id").references(() => formVersions.id, {
      onDelete: "set null",
    }),

    /**
     * OPTIONAL RESPONDENT EMAIL
     */
    respondentEmail: varchar("respondent_email", {
      length: 255,
    }),

    /**
     * RESPONSE STATE
     */
    responseStatus: responseStatusEnum("response_status").notNull().default("started"),

    /**
     * COMPLETION TIME
     */
    submissionTimeMs: integer("submission_time_ms"),

    /**
     * PRIVACY-SAFE IP HASH
     */
    ipHash: varchar("ip_hash", {
      length: 255,
    }),

    /**
     * GEO ANALYTICS
     */
    country: varchar("country", {
      length: 80,
    }),

    city: varchar("city", {
      length: 80,
    }),

    /**
     * DEVICE INFO
     */
    userAgent: text("user_agent"),

    /**
     * COMPLETION TIMESTAMP
     */
    submittedAt: timestamp("submitted_at", {
      withTimezone: true,
      mode: "date",
    }),

    /**
     * SESSION START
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
     * FORM LOOKUPS
     */
    formIdIndex: index("form_responses_form_id_idx").on(table.formId),

    /**
     * DASHBOARD SORTING
     */
    submittedAtIndex: index("form_responses_submitted_at_idx").on(table.submittedAt),

    /**
     * OPTIMIZED DASHBOARD QUERY
     */
    formSubmittedIndex: index("form_responses_form_submitted_idx").on(
      table.formId,
      table.submittedAt,
    ),

    /**
     * ANALYTICS FILTERING
     */
    responseStatusIndex: index("form_responses_status_idx").on(table.responseStatus),

    /**
     * VERSION ANALYTICS
     */
    versionIndex: index("form_responses_version_idx").on(table.formVersionId),
  }),
);

/**
 * TYPES
 */

export type FormResponse = typeof formResponses.$inferSelect;

export type NewFormResponse = typeof formResponses.$inferInsert;
