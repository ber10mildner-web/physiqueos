import { describe, expect, it } from "vitest";
import { chunk, confirmationMail, footer, newsMails, TOKEN_RE } from "./mail";

const sender = { name: "Max Muster", street: "Weg 1", city: "12345 Ort", email: "hallo@visely.de" };
const T = "123e4567-e89b-12d3-a456-426614174000";

describe("newsletter mails", () => {
  it("every news mail has the sender address, an unsubscribe link and the one-click headers", () => {
    const [m] = newsMails("Visely <news@visely.de>", "https://www.visely.de", "Neu", "Hallo", [{ email: "a@b.de", token: T }], sender);
    expect(m.text).toContain(`https://www.visely.de/newsletter?abmelden=${T}`);
    expect(m.text).toContain("Max Muster, Weg 1, 12345 Ort");
    expect(m.text).toContain("/impressum");
    expect(m.headers["List-Unsubscribe"]).toBe(`<https://www.visely.de/api/newsletter/unsubscribe?token=${T}>`);
    expect(m.headers["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
  });

  it("confirmation mail links to the confirm page", () => {
    expect(confirmationMail("https://x.de", T, sender).text).toContain(`https://x.de/newsletter?bestaetigen=${T}`);
    expect(confirmationMail("https://x.de", T, sender, "en").subject).toMatch(/confirm/i);
  });

  it("test mails say they have no unsubscribe link", () => {
    expect(footer("https://x.de", null, sender)).toContain("Testversand");
  });

  it("splits into batches of 100 and checks tokens", () => {
    expect(chunk(Array.from({ length: 205 }, (_, i) => i), 100).map((c) => c.length)).toEqual([100, 100, 5]);
    expect(TOKEN_RE.test(T)).toBe(true);
    expect(TOKEN_RE.test("x' or 1=1")).toBe(false);
  });
});
