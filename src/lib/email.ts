import "server-only";

export type Mail = {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  attachments?: { filename: string; content: string; contentType?: string }[];
};

export type MailResult = { sent: true; id: string } | { sent: false; reason: string };

/**
 * Sends through Resend's HTTP API (no SDK needed). Without RESEND_API_KEY the
 * message is logged instead, so local bookings still work end to end.
 * Never throws: a failed email must not fail the booking it belongs to.
 */
export async function sendMail(mail: Mail): Promise<MailResult> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) {
    console.info(`[email] RESEND_API_KEY/EMAIL_FROM not set; would send "${mail.subject}" to ${[mail.to].flat().join(", ")}`);
    return { sent: false, reason: "not-configured" };
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        from,
        to: [mail.to].flat(),
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
        reply_to: mail.replyTo,
        attachments: mail.attachments?.map((a) => ({
          filename: a.filename,
          content: Buffer.from(a.content, "utf8").toString("base64"),
          content_type: a.contentType,
        })),
      }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) {
      const body = await res.text();
      console.error(`[email] Resend ${res.status}: ${body.slice(0, 300)}`);
      return { sent: false, reason: `http-${res.status}` };
    }
    const { id } = (await res.json()) as { id: string };
    return { sent: true, id };
  } catch (e) {
    console.error("[email] send failed:", e);
    return { sent: false, reason: "network" };
  }
}

/** Minimal HTML escaping for values placed into email templates. */
export const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
