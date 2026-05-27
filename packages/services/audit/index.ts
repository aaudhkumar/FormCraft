import { db } from "@repo/database";
import { auditLogs } from "@repo/database/schema";

export async function writeAuditLog(
  tx: typeof db | any,
  entry: {
    actorUserId: string | null;
    entityType: "form" | "user" | "session" | "response" | string;
    entityId: string;
    action: string;
    oldValues?: Record<string, unknown> | null;
    newValues?: Record<string, unknown> | null;
  },
) {
  await tx.insert(auditLogs).values({
    actorUserId: entry.actorUserId,
    entityType: entry.entityType,
    entityId: entry.entityId,
    action: entry.action,
    oldValues: entry.oldValues,
    newValues: entry.newValues,
  });
}
