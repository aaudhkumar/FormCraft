// packages/db/src/schema/audit-logs.ts

import { pgTable, uuid, varchar, jsonb, timestamp, index } from "drizzle-orm/pg-core";

import { sql } from "drizzle-orm";

import { users } from "./users";

export const auditLogs = pgTable(
  "audit_logs",
  {
    /**
     * PRIMARY KEY
     */
    id: uuid("id")
      .default(sql`gen_random_uuid()`)
      .primaryKey(),

    /**
     * USER WHO PERFORMED ACTION
     */
    actorUserId: uuid("actor_user_id").references(() => users.id, {
      onDelete: "set null",
    }),

    /**
     * ENTITY TYPE
     */
    entityType: varchar("entity_type", {
      length: 80,
    }).notNull(),

    /**
     * ENTITY IDENTIFIER
     */
    entityId: uuid("entity_id").notNull(),

    /**
     * ACTION PERFORMED
     */
    action: varchar("action", {
      length: 80,
    }).notNull(),

    /**
     * BEFORE STATE
     */
    oldValues: jsonb("old_values"),

    /**
     * AFTER STATE
     */
    newValues: jsonb("new_values"),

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
     * USER ACTIVITY LOOKUPS
     */
    actorUserIndex: index("audit_logs_actor_user_idx").on(table.actorUserId),

    /**
     * ENTITY TIMELINE LOOKUPS
     */

    entityIndex: index("audit_logs_entity_idx").on(table.entityType, table.entityId),

    /**
     * ACTION FILTERING
     */
    actionIndex: index("audit_logs_action_idx").on(table.action),

    /**
     * TIMELINE SORTING
     */
    createdAtIndex: index("audit_logs_created_at_idx").on(table.createdAt),
  }),
);

/**
 * TYPES
 */

export type AuditLog = typeof auditLogs.$inferSelect;

export type NewAuditLog = typeof auditLogs.$inferInsert;
