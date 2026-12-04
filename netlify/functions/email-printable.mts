import type { Config } from "@netlify/functions";
import { Resend } from "resend";
import { createHash } from "node:crypto";
import { jsonResponse, siteUrl, supabaseAdmin } from "./_shared.mts";

/**
 * "Email it to me": sends a parent links to one of the site's own printables,
 * so a phone visitor can print it later from a computer.
 *
 * Abuse model: this emails any address a visitor types, so it must never be a
 * relay. The visitor picks a printable from a fixed allowlist and nothing
 * else - no free text, no uploads; the email is links to our own files. Every
 * send is logged (hashed recipient only) and capped per recipient and per day
 * across the site, which also protects the Resend quota the moderation,
 * survey and welcome emails share. If the log can't be read, we don't send.
 */

const PRINTABLES: Record<string, { title: string; tip?: string }> = {
  "tooth-fairy-letter-template": {
    title: "Tooth Fairy letter (fill-in template)",
    tip: "Fill the blank with a quality you've actually seen growing in your child this week. That's the line they'll remember.",
  },
  "tooth-fairy-letter-example": { title: "Tooth Fairy letter (filled-in example)" },
  "tooth-fairy-first-tooth-letter": {
    title: "First tooth letter from the Tooth Fairy",
    tip: "First teeth hold the most. Pick the quality you noticed most this year.",
  },
  "tooth-fairy-goodbye-letter": { title: "Tooth Fairy goodbye letter for the last tooth" },
  "tooth-fairy-late-letter": { title: "Tooth Fairy late letter (sorry I'm late)" },
  "tooth-fairy-secret-letter": { title: "Tooth Fairy truth letter: you're in on the secret" },
  "letter-to-the-tooth-fairy-from-child": { title: "Letter to the Tooth Fairy (for kids to fill in)" },
  "first-tooth-keepsake-certificate": { title: "First lost tooth certificate" },
  "tooth-fairy-parent-guide": { title: "Tooth Fairy parent guide" },
  "free-tooth-fairy-coloring-page": { title: "Tooth Fairy coloring page" },
};

const EMAIL_RE = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;
const PAGE_RE = /^[a-z0-9/_-]{1,80}$/;
const PER_RECIPIENT_PER_DAY = 3;
const SITE_PER_DAY = 60;

interface Payload {
  email?: unknown;
  printable?: unknown;
  page?: unknown;
  honeypot?: unknown;
}

const hashRecipient = (email: string) =>
  createHash("sha256")
    .update(`${process.env.MODERATION_SECRET ?? ""}:${email}`)
    .digest("hex");

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function emailHtml(file: string, title: string, tip?: string): string {
  const base = siteUrl();
  const pdf = `${base}/downloads/${file}.pdf`;
  const jpg = `${base}/downloads/${file}.jpg`;
  return `<div style="font-family: Georgia, serif; max-width: 480px; margin: 0 auto; color: #2A2540; line-height: 1.6;">
    <p>Here's your ${escapeHtml(title)}, ready for whenever you're near a printer.</p>
    <p style="margin: 28px 0;">
      <a href="${pdf}" style="background:#6B4FA0; color:#fff; padding:12px 22px; border-radius:999px; text-decoration:none; font-family: system-ui, sans-serif; font-size: 15px;">Open the PDF to print</a>
    </p>
    <p style="font-size: 14px;">Prefer an image? <a href="${jpg}">Here's the image version</a>.</p>
    ${tip ? `<p style="font-size: 14px;">${escapeHtml(tip)}</p>` : ""}
    <p style="font-size: 14px;">One more tip: write small. A note in tiny handwriting looks like it came from someone very small.</p>
    <p style="font-size: 14px;">Want one written for you instead? <a href="${base}/letters-to-the-tooth-fairy?type=from">The letter maker</a> does it in a minute, free.</p>
    <p style="color:#8B6F1A; font-size: 12px; margin-top: 28px;">You're getting this one-time email because someone asked wigglytoothworkshop.com to send this printable to this address. You're only on our mailing list if you chose to join.</p>
  </div>`;
}

export default async (req: Request): Promise<Response> => {
  if (req.method !== "POST") return jsonResponse(405, { error: "Method not allowed" });

  let body: Payload;
  try {
    body = (await req.json()) as Payload;
  } catch {
    return jsonResponse(400, { error: "Invalid request." });
  }

  // Bots fill the hidden field; tell them it worked and do nothing.
  if (body.honeypot) return jsonResponse(200, { ok: true });

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email || email.length > 200 || !EMAIL_RE.test(email)) {
    return jsonResponse(400, { error: "Please enter a valid email address." });
  }
  const file = typeof body.printable === "string" ? body.printable : "";
  const printable = Object.prototype.hasOwnProperty.call(PRINTABLES, file) ? PRINTABLES[file] : null;
  if (!printable) return jsonResponse(400, { error: "Unknown printable." });
  const page = typeof body.page === "string" && PAGE_RE.test(body.page) ? body.page : null;

  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey || !process.env.MODERATION_SECRET) {
    console.error("email-printable misconfigured: missing RESEND_API_KEY or MODERATION_SECRET");
    return jsonResponse(503, { error: "Emailing isn't available right now. Please download it instead." });
  }

  let supabase: ReturnType<typeof supabaseAdmin>;
  try {
    supabase = supabaseAdmin();
  } catch (e) {
    console.error("email-printable misconfigured:", e);
    return jsonResponse(503, { error: "Emailing isn't available right now. Please download it instead." });
  }

  const recipientHash = hashRecipient(email);
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const [mine, all] = await Promise.all([
    supabase
      .from("printable_email_sends")
      .select("id", { count: "exact", head: true })
      .eq("recipient_hash", recipientHash)
      .gte("created_at", since),
    supabase
      .from("printable_email_sends")
      .select("id", { count: "exact", head: true })
      .gte("created_at", since),
  ]);
  if (mine.error || all.error) {
    // Fail closed: without the log we can't enforce the caps.
    console.error("email-printable rate-limit check failed:", mine.error ?? all.error);
    return jsonResponse(503, { error: "Emailing isn't available right now. Please download it instead." });
  }
  if ((mine.count ?? 0) >= PER_RECIPIENT_PER_DAY) {
    return jsonResponse(429, { error: "We've already emailed this address a few times today. Please download it instead." });
  }
  if ((all.count ?? 0) >= SITE_PER_DAY) {
    console.error("email-printable: site-wide daily cap reached");
    return jsonResponse(429, { error: "Emailing is busy right now. Please download it instead." });
  }

  const fromAddress = process.env.EMAIL_FROM || "Wiggly Tooth Workshop <letters@wigglytoothworkshop.com>";
  try {
    const { error } = await new Resend(resendKey).emails.send({
      from: fromAddress,
      to: email,
      subject: `Your Tooth Fairy printable: ${printable.title}`,
      html: emailHtml(file, printable.title, printable.tip),
    });
    if (error) throw error;
  } catch (e) {
    console.error("email-printable send failed:", e);
    return jsonResponse(502, { error: "We couldn't send that email. Please try again, or download it instead." });
  }

  const { error: logError } = await supabase
    .from("printable_email_sends")
    .insert({ recipient_hash: recipientHash, printable: file, page });
  if (logError) console.error("email-printable log insert failed:", logError);

  return jsonResponse(200, { ok: true });
};

export const config: Config = {
  path: "/.netlify/functions/email-printable",
};
