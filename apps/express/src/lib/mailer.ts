// mailer: one place for all email, provider picked by env
// MAIL_PROVIDER=azure | resend | console (default console)
// console = demo mode, mail prints to terminal and the ui shows
// dev_otp / dev_invite_link. a real provider hides those fields.
// SECURITY: never return an otp or invite token with a real mailer.
import { EmailClient } from "@azure/communication-email";

export type MailProvider = "azure" | "resend" | "console";

// which provider is on right now
export function mailProvider(): MailProvider {
  const picked = (process.env.MAIL_PROVIDER || "").toLowerCase();
  if (picked === "azure" || picked === "resend" || picked === "console") {
    return picked;
  }
  // old behaviour: a resend key alone meant real mail
  return process.env.RESEND_API_KEY ? "resend" : "console";
}

// true only in demo mode, so dev fields stay hidden with real mail
export function mailerConsoleOnly() {
  return mailProvider() === "console";
}

// small error type so callers can show a clean retry message
export class MailSendError extends Error {}

// azure client is made once and reused
let azureClient: EmailClient | null = null;

// test hook: unit tests pass a fake client, no real email goes out
export function setAzureClientForTest(client: unknown) {
  azureClient = client as EmailClient | null;
}

function getAzureClient() {
  if (!azureClient) {
    const connectionString = process.env.ACS_CONNECTION_STRING;
    if (!connectionString) {
      throw new MailSendError("ACS_CONNECTION_STRING is not set");
    }
    azureClient = new EmailClient(connectionString);
  }
  return azureClient;
}

// escape user text before it goes into html
function esc(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

// one simple html shell for every mail
function shell(title: string, bodyHtml: string) {
  return `<div style="font-family:Arial,sans-serif;color:#2B2145;max-width:480px;margin:0 auto;padding:24px">
<h2 style="color:#6A45E8">${esc(title)}</h2>
${bodyHtml}
<p style="color:#8a84a3;font-size:12px">PlacePath · campus placements, sorted</p>
</div>`;
}

// send one mail through the picked provider
async function sendEmail(to: string, subject: string, plainText: string, html: string) {
  const provider = mailProvider();

  if (provider === "console") {
    console.log("");
    console.log(`[mail] To ${to}: ${subject}`);
    console.log(plainText);
    console.log("");
    return;
  }

  try {
    if (provider === "azure") {
      const sender = process.env.ACS_SENDER_ADDRESS;
      if (!sender) throw new MailSendError("ACS_SENDER_ADDRESS is not set");

      const poller = await getAzureClient().beginSend({
        senderAddress: sender,
        content: { subject, plainText, html },
        recipients: { to: [{ address: to }] },
      });
      const result = await poller.pollUntilDone();
      if (result.status !== "Succeeded") {
        throw new MailSendError(`Azure email failed: ${result.status}`);
      }
      console.log(`[mail] azure sent to ${to}, id ${result.id}`);
      return;
    }

    // resend: plain https call, no extra package needed
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) throw new MailSendError("RESEND_API_KEY is not set");

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.MAIL_FROM || "PlacePath <onboarding@resend.dev>",
        to: [to],
        subject,
        text: plainText,
        html,
      }),
    });
    if (!res.ok) throw new MailSendError(`Resend email failed: ${res.status}`);
    console.log(`[mail] resend sent to ${to}`);
  } catch (err) {
    // log the real reason, caller shows a clean message
    console.error(`[mail] send failed to ${to}:`, err);
    throw err instanceof MailSendError
      ? err
      : new MailSendError("Email could not be sent");
  }
}

// web app base url for links inside mail
function appUrl() {
  return (process.env.APP_URL || "https://placepath-web.vercel.app").replace(/\/$/, "");
}

// send the otp code
export async function sendOtpEmail(email: string, code: string) {
  await sendEmail(
    email,
    `Your PlacePath code: ${code}`,
    `Your PlacePath OTP is ${code}. It works for 10 minutes. Do not share this code with anyone.`,
    shell(
      "Your PlacePath code",
      `<p>Your one-time code is:</p>
<p style="font-size:32px;font-weight:bold;letter-spacing:6px">${esc(code)}</p>
<p>It works for 10 minutes. Do not share this code with anyone.</p>`,
    ),
  );
}

// send the invite link
export async function sendInviteEmail(email: string, token: string) {
  const link = `${appUrl()}/accept-invite?token=${token}`;
  await sendEmail(
    email,
    "You are invited to PlacePath",
    `You have been invited to PlacePath. Set your password here: ${link}\nThe link works for 7 days.`,
    shell(
      "You are invited to PlacePath",
      `<p>Set your password to join:</p>
<p><a href="${esc(link)}" style="background:#6A45E8;color:#fff;padding:12px 24px;border-radius:999px;text-decoration:none">Accept invite</a></p>
<p>The link works for 7 days.</p>`,
    ),
  );
}

// send the welcome mail with temp password (imported students)
export async function sendWelcomeEmail(email: string, tempPassword: string) {
  await sendEmail(
    email,
    "Welcome to PlacePath",
    `Welcome to PlacePath. Sign in here: ${appUrl()}/login\nTemporary password: ${tempPassword}\nYou will set a new password after signing in. The temp password works for 7 days.`,
    shell(
      "Welcome to PlacePath",
      `<p>Your placement cell added you to PlacePath.</p>
<p><a href="${esc(appUrl())}/login" style="background:#6A45E8;color:#fff;padding:12px 24px;border-radius:999px;text-decoration:none">Sign in to PlacePath</a></p>
<p>Sign in with this temporary password:</p>
<p style="font-size:20px;font-weight:bold">${esc(tempPassword)}</p>
<p>You will set a new password after signing in. The temp password works for 7 days.</p>`,
    ),
  );
}

// send the offer mail (ready to wire where offers are issued)
export async function sendOfferEmail(
  email: string,
  companyName: string,
  packageLpa: number,
) {
  await sendEmail(
    email,
    `Offer from ${companyName} on PlacePath`,
    `Good news. ${companyName} has offered you ${packageLpa} LPA. Open PlacePath to accept or decline before the deadline.`,
    shell(
      `Offer from ${companyName}`,
      `<p>Good news. <b>${esc(companyName)}</b> has offered you <b>${packageLpa} LPA</b>.</p>
<p>Open PlacePath to accept or decline before the deadline.</p>`,
    ),
  );
}
