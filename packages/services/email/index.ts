import { Resend } from "resend";
import { buildResponseNotificationEmail } from "./templates/response-notification";
import { buildResetPasswordEmail } from "./templates/reset-password";
import { buildVerifyEmailTemplate } from "./templates/verify-email";
import { buildWelcomeEmail } from "./templates/welcome";

export {
  buildResponseNotificationEmail,
  buildResetPasswordEmail,
  buildVerifyEmailTemplate,
  buildWelcomeEmail,
};

export interface SendEmailInput {
  to: string;
  subject: string;
  text: string;
  from?: string;
  replyTo?: string;
}

export interface SendEmailResult {
  provider: "resend";
  status: "sent" | "failed";
  messageId?: string | null;
}

let resendClient: Resend | null = null;

function getResendClient() {
  if (resendClient) return resendClient;
  if (!process.env.RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY is not set");
  }
  resendClient = new Resend(process.env.RESEND_API_KEY);
  return resendClient;
}

export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const isMockMode = !apiKey || apiKey === "your-resend-api-key-here" || apiKey.startsWith("your-");

  if (isMockMode) {
    console.log("\n==================================================");
    console.log(`📧 [MOCK EMAIL SEND] (Development Mode - Resend)`);
    console.log(`To:      ${input.to}`);
    console.log(`From:    ${input.from || process.env.EMAIL_FROM || "FormCraft <aaudhkumar01@gmail.com>"}`);
    console.log(`Subject: ${input.subject}`);
    console.log(`Body:`);
    console.log(input.text);
    console.log("==================================================\n");

    return {
      provider: "resend",
      status: "sent",
      messageId: `mock-msg-${Math.random().toString(36).substring(2, 11)}`,
    };
  }

  const resend = getResendClient();
  const fromAddress = input.from || process.env.EMAIL_FROM || process.env.RESEND_FROM || "FormCraft <noreply@formcraft.space>";

  const response = await resend.emails.send({
    from: fromAddress,
    to: input.to,
    subject: input.subject,
    text: input.text,
    replyTo: input.replyTo,
  });

  if (response.error) {
    console.error("🔥 Resend API Error:", response.error);
    throw new Error(response.error.message);
  }

  return {
    provider: "resend",
    status: "sent",
    messageId: response.data?.id ?? null,
  };
}
