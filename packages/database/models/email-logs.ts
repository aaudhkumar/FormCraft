// packages/db/src/schema/email-logs.ts
import { pgTable, uuid, varchar, text, timestamp, index } from "drizzle-orm/pg-core";

import { sql } from "drizzle-orm";

import { forms } from "./forms";
import { formResponses } from "./form-responses";

export const emailLogs = pgTable(
  "email_logs",
  {
    /**
     * PRIMARY KEY
     */
    id: uuid("id")
      .default(sql`gen_random_uuid()`)
      .primaryKey(),

    /**
     * RELATED FORM
     */
    formId: uuid("form_id").references(() => forms.id, {
      onDelete: "cascade",
    }),

    /**
     * RELATED RESPONSE
     */
    responseId: uuid("response_id").references(() => formResponses.id, {
      onDelete: "cascade",
    }),

    /**
     * RECIPIENT EMAIL
     */
    recipientEmail: varchar("recipient_email", {
      length: 255,
    }).notNull(),

    /**
     * EMAIL CATEGORY
     */
    emailType: varchar("email_type", {
      length: 80,
    }).notNull(),

    /**
     * PROVIDER DELIVERY ID
     */
    providerMessageId: text("provider_message_id"),

    /**
     * DELIVERY STATUS
     */
    status: varchar("status", {
      length: 40,
    }).notNull(),

    /**
     * SENT TIMESTAMP
     */
    sentAt: timestamp("sent_at", {
      withTimezone: true,
      mode: "date",
    })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    /**
     * FORM EMAIL HISTORY
     */
    formIdIndex: index("email_logs_form_id_idx").on(table.formId),

    /**
     * RESPONSE EMAIL HISTORY
     */
    responseIdIndex: index("email_logs_response_id_idx").on(table.responseId),

    /**
     * DELIVERY STATUS TRACKING
     */
    statusIndex: index("email_logs_status_idx").on(table.status),

    /**
     * PROVIDER WEBHOOK LOOKUPS
     */
    providerMessageIndex: index("email_logs_provider_msg_idx").on(table.providerMessageId),
  }),
);

/**
 * TYPES
 */

export type EmailLog = typeof emailLogs.$inferSelect;

export type NewEmailLog = typeof emailLogs.$inferInsert;
