// mailer unit tests: fake azure client, no real email ever goes out
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  mailProvider,
  mailerConsoleOnly,
  sendOtpEmail,
  sendInviteEmail,
  setAzureClientForTest,
  MailSendError,
} from "./lib/mailer.js";

// save env so tests do not leak into each other
const savedEnv = { ...process.env };

beforeEach(() => {
  delete process.env.MAIL_PROVIDER;
  delete process.env.RESEND_API_KEY;
  delete process.env.ACS_CONNECTION_STRING;
  delete process.env.ACS_SENDER_ADDRESS;
  setAzureClientForTest(null);
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  process.env = { ...savedEnv };
  setAzureClientForTest(null);
  vi.restoreAllMocks();
});

describe("provider pick", () => {
  it("defaults to console, dev fields allowed", () => {
    expect(mailProvider()).toBe("console");
    expect(mailerConsoleOnly()).toBe(true);
  });

  it("azure hides dev fields", () => {
    process.env.MAIL_PROVIDER = "azure";
    expect(mailProvider()).toBe("azure");
    expect(mailerConsoleOnly()).toBe(false);
  });

  it("old resend key alone still means real mail", () => {
    process.env.RESEND_API_KEY = "test-key";
    expect(mailProvider()).toBe("resend");
    expect(mailerConsoleOnly()).toBe(false);
  });
});

describe("azure send", () => {
  it("sends otp through the fake client", async () => {
    process.env.MAIL_PROVIDER = "azure";
    process.env.ACS_SENDER_ADDRESS = "DoNotReply@example.azurecomm.net";

    const beginSend = vi.fn(async (_message: any) => ({
      pollUntilDone: async () => ({ status: "Succeeded", id: "msg-1" }),
    }));
    setAzureClientForTest({ beginSend });

    await sendOtpEmail("student@demo.edu", "123456");

    expect(beginSend).toHaveBeenCalledOnce();
    const message = beginSend.mock.calls[0][0] as any;
    expect(message.senderAddress).toBe("DoNotReply@example.azurecomm.net");
    expect(message.recipients.to[0].address).toBe("student@demo.edu");
    expect(message.content.plainText).toContain("123456");
    expect(message.content.html).toContain("123456");
  });

  it("invite mail carries the full accept link", async () => {
    process.env.MAIL_PROVIDER = "azure";
    process.env.ACS_SENDER_ADDRESS = "DoNotReply@example.azurecomm.net";

    const beginSend = vi.fn(async (_message: any) => ({
      pollUntilDone: async () => ({ status: "Succeeded", id: "msg-2" }),
    }));
    setAzureClientForTest({ beginSend });

    await sendInviteEmail("dept@demo.edu", "tok123");

    const message = beginSend.mock.calls[0][0] as any;
    expect(message.content.plainText).toContain("/accept-invite?token=tok123");
  });

  it("failed status throws a clean mail error", async () => {
    process.env.MAIL_PROVIDER = "azure";
    process.env.ACS_SENDER_ADDRESS = "DoNotReply@example.azurecomm.net";
    setAzureClientForTest({
      beginSend: async () => ({
        pollUntilDone: async () => ({ status: "Failed", id: "msg-3" }),
      }),
    });

    await expect(sendOtpEmail("student@demo.edu", "123456")).rejects.toBeInstanceOf(
      MailSendError,
    );
  });

  it("missing sender throws instead of leaking dev otp", async () => {
    process.env.MAIL_PROVIDER = "azure";
    expect(mailerConsoleOnly()).toBe(false);
    await expect(sendOtpEmail("student@demo.edu", "123456")).rejects.toBeInstanceOf(
      MailSendError,
    );
  });
});
