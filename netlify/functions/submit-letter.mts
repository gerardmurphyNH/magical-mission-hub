import type { Config } from "@netlify/functions";
import { Resend } from "resend";
import { supabaseAdmin, moderationLink, siteUrl, jsonResponse } from "./_shared.mts";
import { publicCity } from "../../src/lib/cityField.ts";

interface LetterPayload {
  letterType: "to" | "from";
  letterBody: string;
  quality: string;
  reason?: string;
  helpCause?: string;
  fairyAction?: string;
  childFirstName?: string;
  cityState?: string;
  parentEmail?: string;
  parentConsent: boolean;
  wallOptIn: boolean;
  socialFeatureConsent: boolean;
  honeypot?: string;
  /** The finished personalized letter, emailed back to the parent. */
  printBody?: string;
}

// One plain address only: no commas, semicolons or angle brackets, so "to"
// can never become a list of recipients.
const EMAIL_RE = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;

const isNonEmptyString = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;

function validate(body: Partial<LetterPayload>): string | null {
  if (body.letterType !== "to" && body.letterType !== "from") return "Invalid letter type.";
  if (!isNonEmptyString(body.letterBody) || body.letterBody.length > 1200) return "Invalid letter body.";
  if (!isNonEmptyString(body.quality) || body.quality.length > 60) return "Invalid quality.";
  if (body.reason && body.reason.length > 300) return "Reason is too long.";
  if (body.helpCause && body.helpCause.length > 300) return "Help cause is too long.";
  if (body.fairyAction && body.fairyAction.length > 300) return "Fairy action is too long.";
  if (body.childFirstName && body.childFirstName.length > 40) return "First name is too long.";
  if (body.cityState && body.cityState.length > 80) return "City/state is too long.";
  if (body.parentEmail && (body.parentEmail.length > 200 || !EMAIL_RE.test(body.parentEmail.trim()))) return "Please enter a valid email address.";
  if (body.printBody && (typeof body.printBody !== "string" || body.printBody.length > 2500)) return "Letter is too long.";
  if (body.parentConsent !== true) return "Parent consent is required.";
  if (body.honeypot) return "Rejected.";
  return null;
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function moderationEmailHtml(row: { id: string; letter_type: string; quality: string; letter_body: string; child_first_name: string | null; city_state: string | null; parent_email: string | null; wall_opt_in: boolean }): string {
  const approveUrl = moderationLink(row.id, "approve");
  const rejectUrl = moderationLink(row.id, "reject");
  const typeLabel = row.letter_type === "to" ? "TO the Tooth Fairy" : "FROM the Tooth Fairy";
  return `
    <div style="font-family: Georgia, serif; max-width: 480px; margin: 0 auto; color: #2A2540;">
      <p style="font-size: 12px; text-transform: uppercase; letter-spacing: 1px; color: #8B6F1A;">New letter ${typeLabel}</p>
      <p style="font-size: 14px;"><strong>Quality:</strong> ${escapeHtml(row.quality)}</p>
      ${row.child_first_name ? `<p style="font-size: 14px;"><strong>Child's first name:</strong> ${escapeHtml(row.child_first_name)}</p>` : ""}
      ${row.city_state ? `<p style="font-size: 14px;"><strong>City/state:</strong> ${escapeHtml(row.city_state)}</p>` : ""}
      ${row.parent_email ? `<p style="font-size: 14px;"><strong>Parent email:</strong> ${escapeHtml(row.parent_email)}</p>` : ""}
      <p style="font-size: 14px;"><strong>Wall of Stories:</strong> ${row.wall_opt_in ? "family opted in (shown anonymously once approved)" : "family opted OUT (stays private even if approved)"}</p>
      <blockquote style="border-left: 3px solid #C9A227; padding-left: 12px; margin: 16px 0; font-size: 15px; line-height: 1.6;">
        ${escapeHtml(row.letter_body)}
      </blockquote>
      ${row.wall_opt_in ? `<div style="margin: 24px 0;">
        <a href="${approveUrl}" style="display: inline-block; background: #16a34a; color: #fff; text-decoration: none; padding: 10px 20px; border-radius: 999px; font-family: system-ui, sans-serif; font-size: 14px; font-weight: 600; margin-right: 10px;">Approve</a>
        <a href="${rejectUrl}" style="display: inline-block; background: #dc2626; color: #fff; text-decoration: none; padding: 10px 20px; border-radius: 999px; font-family: system-ui, sans-serif; font-size: 14px; font-weight: 600;">Reject</a>
      </div>
      <p style="font-size: 11px; color: #8B6F1A; font-family: system-ui, sans-serif;">Each button opens a quick confirmation page, no login needed. Submission ID: ${row.id}</p>` : `
      <p style="font-size: 14px; background: #F3F0FF; border-radius: 8px; padding: 10px 12px;"><strong>No action needed.</strong> This family kept their letter private, so it can't go on the Wall. They already have their letter.</p>
      <p style="font-size: 11px; color: #8B6F1A; font-family: system-ui, sans-serif;">Submission ID: ${row.id}</p>`}
    </div>`;
}

export default async (req: Request): Promise<Response> => {
  if (req.method !== "POST") return jsonResponse(405, { error: "Method not allowed" });

  let body: Partial<LetterPayload>;
  try {
    body = (await req.json()) as Partial<LetterPayload>;
  } catch {
    return jsonResponse(400, { error: "Invalid JSON body." });
  }

  const validationError = validate(body);
  if (validationError) return jsonResponse(400, { error: validationError });

  let supabase: ReturnType<typeof supabaseAdmin>;
  try {
    supabase = supabaseAdmin();
  } catch (e) {
    console.error("submit-letter misconfigured:", e);
    return jsonResponse(500, { error: "Submissions aren't available right now. Please try again later." });
  }

  const { data: row, error } = await supabase
    .from("letters")
    .insert({
      letter_type: body.letterType,
      letter_body: body.letterBody!.trim(),
      quality: body.quality!.trim(),
      reason: body.reason?.trim() || null,
      help_cause: body.helpCause?.trim() || null,
      fairy_action: body.fairyAction?.trim() || null,
      child_first_name: body.childFirstName?.trim() || null,
      // Shown on the public Wall: anything that looks like a street address is
      // dropped, and the letter is still saved. The form explains it up front.
      city_state: publicCity(body.cityState),
      parent_email: body.parentEmail?.trim() || null,
      parent_consent: true,
      wall_opt_in: body.wallOptIn !== false,
      social_feature_consent: body.socialFeatureConsent === true,
      status: "pending",
    })
    .select("id, letter_type, quality, letter_body, child_first_name, city_state, parent_email, wall_opt_in")
    .single();

  if (error || !row) {
    console.error("submit-letter insert failed:", error);
    return jsonResponse(500, { error: "Could not save the letter. Please try again." });
  }

  // Best-effort emails — a failure here shouldn't fail the submission, since
  // the letter is already safely stored and awaiting moderation either way.
  const resendKey = process.env.RESEND_API_KEY;
  const moderatorEmail = process.env.MODERATOR_EMAIL || "gerard@wigglytoothworkshop.com";
  const fromAddress = process.env.EMAIL_FROM || "Wiggly Tooth Workshop <letters@wigglytoothworkshop.com>";

  if (resendKey) {
    const resend = new Resend(resendKey);
    try {
      await resend.emails.send({
        from: fromAddress,
        to: moderatorEmail,
        subject: row.wall_opt_in
          ? `New letter to review: ${row.quality} (${row.letter_type === "to" ? "TO" : "FROM"} the Tooth Fairy)`
          : `Private letter, no action needed: ${row.quality} (${row.letter_type === "to" ? "TO" : "FROM"} the Tooth Fairy)`,
        html: moderationEmailHtml(row),
      });
    } catch (e) {
      console.error("Moderator notification email failed:", e);
    }

    if (row.parent_email) {
      // The finished letter itself, so a parent who made it on a phone can
      // print it later. Text only (escaped), never an attachment.
      const printBody = typeof body.printBody === "string" ? body.printBody.trim() : "";
      const letterBlock = printBody
        ? `<p>Here's your letter, ready to print. Open this email on a computer and print it, or
            <a href="${siteUrl()}/letters-to-the-tooth-fairy?type=${row.letter_type}">make it again as a PDF</a>.</p>
            <div style="border: 2px solid #C9A227; background: #FBF9FF; padding: 28px 26px; margin: 20px 0 28px; font-size: 16px; line-height: 1.8;">
              ${printBody
                .split(/\n\n+/)
                .map((para) => `<p style="margin: 0 0 1em;">${escapeHtml(para).replace(/\n/g, "<br>")}</p>`)
                .join("")}
            </div>`
        : "";
      try {
        await resend.emails.send({
          from: fromAddress,
          to: row.parent_email,
          subject: letterBlock
            ? row.wall_opt_in
              ? "Your Tooth Fairy letter, and your story is on its way to the Wall"
              : "Your Tooth Fairy letter, ready to print"
            : row.wall_opt_in
              ? "Your story is on its way to the Wall of Stories"
              : "Thank you for writing to the Tooth Fairy",
          html: row.wall_opt_in
            ? `<div style="font-family: Georgia, serif; max-width: 480px; margin: 0 auto; color: #2A2540;">
            ${letterBlock}
            <p>Thank you for sharing your family's story with the Wiggly Tooth Workshop.</p>
            <p>A person at the Workshop reads every story before it goes on the
            <a href="${siteUrl()}/letters-to-the-tooth-fairy#wall">Wall of Stories</a>, usually within a day or two.
            We'll email you as soon as yours is up. It's anonymous: the quality, the good it did, and your city
            if you gave one, never your child's name or your email.</p>
            <p style="color:#8B6F1A; font-size: 12px;">wigglytoothworkshop.com</p>
          </div>`
            : `<div style="font-family: Georgia, serif; max-width: 480px; margin: 0 auto; color: #2A2540;">
            ${letterBlock}
            <p>Thank you for making a letter with the Wiggly Tooth Workshop.</p>
            <p>Your letter stays private: it won't appear on the Wall of Stories or anywhere else on the site.
            If you ever want to write another, <a href="${siteUrl()}/letters-to-the-tooth-fairy">the letter maker is here</a>.</p>
            <p style="color:#8B6F1A; font-size: 12px;">wigglytoothworkshop.com</p>
          </div>`,
        });
      } catch (e) {
        console.error("Parent confirmation email failed:", e);
      }
    }
  }

  return jsonResponse(200, { ok: true, id: row.id });
};

export const config: Config = {
  path: "/.netlify/functions/submit-letter",
};
