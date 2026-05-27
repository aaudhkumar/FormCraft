import { Queue, Worker } from "bullmq";
import IORedis from "ioredis";
import { db, eq } from "@repo/database";
import { formResponses, forms, users, emailLogs } from "@repo/database/schema";
import { analyticsService } from "../analytics";
import { buildResponseNotificationEmail, sendEmail } from "../email";

const redisUrl = process.env.REDIS_URL ?? "redis://localhost:6379";
const connection = new IORedis(redisUrl, { maxRetriesPerRequest: null });

export const responseQueue = new Queue("response-jobs", { connection });
export const analyticsQueue = new Queue("analytics-jobs", { connection });

export async function enqueueResponseJobs(formId: string, responseId: string) {
  await responseQueue.add("response-notify", { formId, responseId });
  await analyticsQueue.add("analytics-refresh", { formId });
}

export function startWorkers() {
  new Worker(
    "response-jobs",
    async (job) => {
      if (job.name !== "response-notify") return;
      const { formId, responseId } = job.data as { formId: string; responseId: string };

      const [formRow] = await db
        .select({
          form: forms,
          ownerEmail: users.email,
        })
        .from(forms)
        .innerJoin(users, eq(forms.ownerId, users.id))
        .where(eq(forms.id, formId))
        .limit(1);

      const [response] = await db
        .select()
        .from(formResponses)
        .where(eq(formResponses.id, responseId))
        .limit(1);

      if (!formRow || !response) return;

      const notification = buildResponseNotificationEmail();
      const emailText = `${notification.body}\n\nForm: ${formRow.form.title}\nResponse ID: ${response.id}`;

      const sendResult = await sendEmail({
        to: formRow.ownerEmail,
        subject: notification.subject,
        text: emailText,
      });

      await db.insert(emailLogs).values({
        formId,
        responseId,
        recipientEmail: formRow.ownerEmail,
        emailType: "response_notification",
        providerMessageId: sendResult.messageId ?? null,
        status: sendResult.status,
      });
    },
    { connection },
  );

  new Worker(
    "analytics-jobs",
    async (job) => {
      if (job.name !== "analytics-refresh") return;
      const { formId } = job.data as { formId: string };
      await analyticsService.refreshFormStats(formId);
    },
    { connection },
  );
}
