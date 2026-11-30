import type { Config } from "@netlify/functions";
import { Resend } from "resend";
import { supabaseAdmin, jsonResponse } from "./_shared.mts";

const ALLOWED_CURRENCIES = new Set(["USD", "CAD", "GBP", "EUR", "JPY"]);
const SYMBOLS: Record<string, string> = { USD: "$", CAD: "C$", GBP: "£", EUR: "€", JPY: "¥" };

// "how_much_calculator" (the calculator's own question), or the quick poll:
// "poll:<page>" for amounts actually left, "poll_planning:<page>" for amounts a
// parent is planning to leave. Planning answers are excluded from the public
// averages by the public_tooth_fairy_stats view.
const SOURCE_RE = /^(how_much_calculator|poll(_planning)?:[a-z0-9-]{1,60})$/;
const DEFAULT_SOURCE = "how_much_calculator";

interface SurveyPayload {
  amount: number;
  currency: string;
  isFirstTooth: boolean;
  childAge?: number;
  honeypot?: string;
  source?: string;
}

function validate(body: Partial<SurveyPayload>): string | null {
  if (typeof body.amount !== "number" || !Number.isFinite(body.amount) || body.amount <= 0 || body.amount > 100000) {
    return "Invalid amount.";
  }
  if (typeof body.currency !== "string" || !ALLOWED_CURRENCIES.has(body.currency)) return "Invalid currency.";
  if (typeof body.isFirstTooth !== "boolean") return "Invalid first-tooth value.";
  if (body.childAge !== undefined) {
    if (typeof body.childAge !== "number" || !Number.isInteger(body.childAge) || body.childAge < 0 || body.childAge > 18) {
      return "Invalid child age.";
    }
  }
  if (body.source !== undefined && (typeof body.source !== "string" || !SOURCE_RE.test(body.source))) {
    return "Invalid source.";
  }
  if (body.honeypot) return "Rejected.";
  return null;
}

export default async (req: Request): Promise<Response> => {
  if (req.method !== "POST") return jsonResponse(405, { error: "Method not allowed" });

  let body: Partial<SurveyPayload>;
  try {
    body = (await req.json()) as Partial<SurveyPayload>;
  } catch {
    return jsonResponse(400, { error: "Invalid JSON body." });
  }

  const validationError = validate(body);
  if (validationError) return jsonResponse(400, { error: validationError });

  let supabase: ReturnType<typeof supabaseAdmin>;
  try {
    supabase = supabaseAdmin();
  } catch (e) {
    console.error("submit-tooth-fairy-amount misconfigured:", e);
    return jsonResponse(500, { error: "Not available right now. Please try again later." });
  }

  const source = body.source ?? DEFAULT_SOURCE;
  const { error } = await supabase.from("tooth_fairy_survey").insert({
    amount: body.amount,
    currency: body.currency,
    is_first_tooth: body.isFirstTooth,
    child_age: body.childAge ?? null,
    source,
  });

  if (error) {
    console.error("submit-tooth-fairy-amount insert failed:", error);
    return jsonResponse(500, { error: "Could not save your answer. Please try again." });
  }

  // Heartbeat email for Gerard with running totals. Best-effort: a failed
  // email never fails the answer, which is already saved.
  await notifyNewAnswer(supabase, {
    amount: body.amount as number,
    currency: body.currency as string,
    isFirstTooth: body.isFirstTooth as boolean,
    childAge: body.childAge,
    source,
  });

  return jsonResponse(200, { ok: true });
};

interface NewAnswer {
  amount: number;
  currency: string;
  isFirstTooth: boolean;
  childAge?: number;
  source: string;
}

const money = (currency: string, n: number): string =>
  `${SYMBOLS[currency] ?? ""}${currency === "JPY" || Number.isInteger(n) ? Math.round(n) : n.toFixed(2)}`;

function describeSource(source: string): string {
  if (source === DEFAULT_SOURCE) return "the payout calculator";
  const [kind, page] = source.split(":");
  return `the quick poll on /${page}${kind === "poll_planning" ? " (planning, not yet left)" : ""}`;
}

async function notifyNewAnswer(supabase: ReturnType<typeof supabaseAdmin>, a: NewAnswer): Promise<void> {
  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) return;
  const to = process.env.MODERATOR_EMAIL || "gerard@wigglytoothworkshop.com";
  const from = process.env.EMAIL_FROM || "Wiggly Tooth Workshop <letters@wigglytoothworkshop.com>";
  const planning = a.source.startsWith("poll_planning:");

  try {
    const { data } = await supabase.from("tooth_fairy_survey").select("amount, currency, is_first_tooth, source");
    const rows = (data ?? []) as { amount: number; currency: string; is_first_tooth: boolean; source: string }[];
    const left = rows.filter((r) => !r.source.startsWith("poll_planning:"));
    const planned = rows.length - left.length;

    const bucket = (first: boolean) => {
      const b = left.filter((r) => r.currency === a.currency && r.is_first_tooth === first);
      const avg = b.length ? b.reduce((sum, r) => sum + Number(r.amount), 0) / b.length : 0;
      return b.length ? `${money(a.currency, avg)} average from ${b.length}` : "no answers yet";
    };

    const what = `${money(a.currency, a.amount)} ${a.isFirstTooth ? "for a first tooth" : "for a tooth"}`;
    await new Resend(resendKey).emails.send({
      from,
      to,
      subject: `Tooth Fairy ${planning ? "plan" : "answer"}: ${what} (${left.length} answers so far)`,
      html: `<div style="font-family: Georgia, serif; max-width: 480px; margin: 0 auto; color: #2A2540;">
        <p>A parent ${planning ? "is planning to leave" : "left"} <strong>${what}</strong>${
          a.childAge !== undefined ? `, child age ${a.childAge}` : ""
        }.</p>
        <p>From ${describeSource(a.source)}.</p>
        <p style="font-size: 20px; margin-top: 20px;">You now have <strong>${left.length}</strong> answers${
          planned ? ` (plus ${planned} planning)` : ""
        }.</p>
        <p>${a.currency}, regular teeth: ${bucket(false)}<br>${a.currency}, first teeth: ${bucket(true)}</p>
        <p style="color:#8B6F1A; font-size: 12px;">Visitors only see an average once a combination has 10 answers.</p>
      </div>`,
    });
  } catch (e) {
    console.error("Survey heartbeat email failed:", e);
  }
}

export const config: Config = {
  path: "/.netlify/functions/submit-tooth-fairy-amount",
};
