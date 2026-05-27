// packages/db/src/schema/form-public-stats.ts

import { pgTable, uuid, bigint, numeric, timestamp, index } from "drizzle-orm/pg-core";

import { forms } from "./forms";

export const formPublicStats = pgTable(
  "form_public_stats",
  {
    /**
     * ONE-TO-ONE FORM RELATION
     */
    formId: uuid("form_id")
      .primaryKey()
      .references(() => forms.id, {
        onDelete: "cascade",
      }),

    /**
     * ANALYTICS COUNTERS
     */
    totalViews: bigint("total_views", {
      mode: "number",
    })
      .notNull()
      .default(0),

    totalStarts: bigint("total_starts", {
      mode: "number",
    })
      .notNull()
      .default(0),

    totalSubmissions: bigint("total_submissions", {
      mode: "number",
    })
      .notNull()
      .default(0),

    /**
     * PERFORMANCE METRICS
     */
    completionRate: numeric("completion_rate", {
      precision: 5,
      scale: 2,
    })
      .notNull()
      .default("0"),

    avgCompletionTimeMs: bigint("avg_completion_time_ms", {
      mode: "number",
    })
      .notNull()
      .default(0),

    bounceRate: numeric("bounce_rate", {
      precision: 5,
      scale: 2,
    })
      .notNull()
      .default("0"),

    /**
     * OPTIONAL EXTRA METRICS
     */
    lastSubmissionAt: timestamp("last_submission_at", {
      withTimezone: true,
      mode: "date",
    }),

    /**
     * TIMESTAMP
     */
    updatedAt: timestamp("updated_at", {
      withTimezone: true,
      mode: "date",
    })
      .defaultNow()
      .notNull(),
  },
  (table) => ({
    /**
     * TRENDING SORTS
     */
    submissionsIndex: index("form_public_stats_submissions_idx").on(table.totalSubmissions),

    /**
     * POPULAR FORMS
     */
    viewsIndex: index("form_public_stats_views_idx").on(table.totalViews),

    /**
     * ANALYTICS SORTING
     */
    completionRateIndex: index("form_public_stats_completion_rate_idx").on(table.completionRate),
  }),
);

/**
 * TYPES
 */

export type FormPublicStats = typeof formPublicStats.$inferSelect;

export type NewFormPublicStats = typeof formPublicStats.$inferInsert;
