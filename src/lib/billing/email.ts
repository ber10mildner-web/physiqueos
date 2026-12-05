import "server-only";

/**
 * Optional e-mail via Resend (RESEND_API_KEY + EMAIL_FROM, e.g. "Visely <kontakt@visely.de>").
 * Used for the cancellation confirmation (§ 312k BGB asks for it in text form).
 * Without a key nothing is sent and the confirmation page says so.
 */
export function emailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim() && process.env.EMAIL_FROM?.trim());
}

export async function sendEmail(to: string, subject: string, text: string, bcc?: string | null): Promise<boolean> {
  if (!emailConfigured()) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY!.trim()}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM!.trim(), to: [to], ...(bcc ? { bcc: [bcc] } : {}), subject, text }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
