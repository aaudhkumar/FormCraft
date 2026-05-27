// packages/db/src/schema/response-events.ts

import { pgTable, uuid, varchar, jsonb, timestamp, index } from "drizzle-orm/pg-core";

import { sql } from "drizzle-orm";

import { formResponses } from "./form-responses";

export const responseEvents = pgTable(
  "response_events",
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
     * EVENT NAME
     */
    eventType: varchar("event_type", {
      length: 80,
    }).notNull(),

    /**
     * FLEXIBLE EVENT PAYLOAD
     */
    metadata: jsonb("metadata").default({}),

    /**
     * EVENT TIMESTAMP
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
     * RESPONSE EVENT LOOKUPS
     */
    responseIdIndex: index("response_events_response_id_idx").on(table.responseId),

    /**
     * ORDERED TIMELINE QUERIES
     */
    responseCreatedIndex: index("response_events_response_created_idx").on(
      table.responseId,
      table.createdAt,
    ),

    /**
     * EVENT ANALYTICS
     */
    eventTypeIndex: index("response_events_event_type_idx").on(table.eventType),
  }),
);

/**
 * TYPES
 */

export type ResponseEvent = typeof responseEvents.$inferSelect;

export type NewResponseEvent = typeof responseEvents.$inferInsert;
