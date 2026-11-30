import { useEffect, useId, useState } from "react";
import { Link } from "react-router-dom";
import { Award, BarChart3, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  CURRENCIES,
  type Currency,
  type AnsweredInfo,
  type SurveyStats,
  MIN_RESPONSES_TO_SHOW,
  deltaDentalReferenceRate,
  detectCurrency,
  fetchToothFairyStats,
  formatAmount,
  formatWhole,
  markAnswered,
  pollAmounts,
  readAnswered,
  submitToothFairyAmount,
} from "@/lib/toothFairySurvey";
import { trackPollNextStep, trackPollVote } from "@/lib/analytics";

interface ToothFairyPollProps {
  /** Route slug without the slash, e.g. "first-tooth-tradition". Stored with each answer. */
  page: string;
  /** Ask about the first tooth instead of a typical tooth. */
  firstTooth?: boolean;
  /** Start on "what are you planning to leave?" for pages read before the visit. */
  initialMode?: "left" | "planning";
  className?: string;
}

type Mode = "left" | "planning";
type Phase = "ask" | "submitting" | "done" | "error";
type FollowUp = "hidden" | "offer" | "submitting" | "done";

const CERTIFICATE_PAGE = "first-tooth-tradition";
const CALCULATOR_PAGE = "how-much-does-the-tooth-fairy-leave";

/**
 * One-tap "what does the Tooth Fairy leave at your house?" poll. Feeds the same
 * anonymous survey as the calculator's "what did you actually leave?" question
 * (no name, no email), and shares its "already answered" flag so nobody is
 * counted twice. After voting, the next step is the free certificate.
 *
 * Everything browser-only (currency guess, the answered flag) happens in an
 * effect, so the prerendered HTML matches the first client render.
 */
const ToothFairyPoll = ({ page, firstTooth = false, initialMode = "left", className = "" }: ToothFairyPollProps) => {
  const headingId = useId();
  const [currency, setCurrency] = useState<Currency>("USD");
  const [mode, setMode] = useState<Mode>(initialMode);
  const [phase, setPhase] = useState<Phase>("ask");
  const [answered, setAnswered] = useState<AnsweredInfo | null>(null);
  const [answeredBefore, setAnsweredBefore] = useState(false);
  const [stats, setStats] = useState<SurveyStats | null>(null);
  const [followUp, setFollowUp] = useState<FollowUp>("hidden");
  const [otherOpen, setOtherOpen] = useState(false);
  const [otherValue, setOtherValue] = useState("");
  const [honeypot, setHoneypot] = useState("");

  const loadStats = async (c: Currency, isFirst: boolean) => {
    try {
      setStats(await fetchToothFairyStats(c, isFirst));
    } catch {
      // Non-critical: the thank-you and the reference figure still show.
    }
  };

  useEffect(() => {
    const previous = readAnswered();
    if (previous) {
      setCurrency(previous.currency);
      setAnswered(previous);
      setAnsweredBefore(true);
      setPhase("done");
      void loadStats(previous.currency, previous.isFirstTooth);
    } else {
      setCurrency(detectCurrency());
    }
  }, []);

  const sourceFor = (m: Mode) => `${m === "planning" ? "poll_planning" : "poll"}:${page}`;

  const vote = async (amount: number, isFirst: boolean, isFollowUp = false) => {
    if (!Number.isFinite(amount) || amount <= 0) {
      setPhase("error");
      return;
    }
    if (isFollowUp) setFollowUp("submitting");
    else setPhase("submitting");
    try {
      await submitToothFairyAmount({ amount, currency, isFirstTooth: isFirst, honeypot, source: sourceFor(mode) });
      trackPollVote(page, mode, currency, isFirst, isFollowUp);
      if (isFollowUp) {
        setFollowUp("done");
        return;
      }
      const info = { currency, isFirstTooth: isFirst, planning: mode === "planning" };
      markAnswered(info);
      setAnswered(info);
      setPhase("done");
      // A typical-tooth answer earns one optional extra tap for the first tooth.
      setFollowUp(mode === "left" && !isFirst ? "offer" : "hidden");
      void loadStats(currency, isFirst);
    } catch {
      if (isFollowUp) setFollowUp("offer");
      else setPhase("error");
    }
  };

  const chips = (onPick: (n: number) => void, disabled: boolean) => (
    <div className="flex flex-wrap gap-2">
      {pollAmounts(currency).map((n) => (
        <button
          key={n}
          type="button"
          disabled={disabled}
          onClick={() => onPick(n)}
          className="min-w-[3.5rem] px-4 py-2 rounded-full border-2 border-primary/30 bg-background font-semibold text-foreground hover:border-primary hover:bg-primary/10 transition-colors disabled:opacity-50"
        >
          {formatWhole(currency, n)}
        </button>
      ))}
    </div>
  );

  const question =
    mode === "planning"
      ? firstTooth
        ? "What are you planning to leave for the first tooth?"
        : "What are you planning to leave?"
      : firstTooth
        ? "What did the Tooth Fairy leave for the first tooth?"
        : "What does the Tooth Fairy leave at your house?";

  const certificateHref = page === CERTIFICATE_PAGE ? "#certificate" : `/${CERTIFICATE_PAGE}#certificate`;
  const shownFirst = answered?.isFirstTooth ?? firstTooth;
  const reference = formatAmount(currency, deltaDentalReferenceRate(currency, shownFirst));

  return (
    <section
      aria-labelledby={headingId}
      className={`relative rounded-2xl border border-primary/20 bg-primary/5 p-5 md:p-6 ${className}`}
    >
      <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary mb-2">
        <BarChart3 className="w-4 h-4" aria-hidden="true" />
        Quick poll · anonymous
      </p>

      {phase !== "done" ? (
        <>
          <p id={headingId} className="font-display text-lg md:text-xl font-semibold text-foreground mb-1">
            {question}
          </p>
          <p className="text-sm text-muted-foreground mb-4">
            {mode === "planning" ? "Your best guess is fine." : firstTooth ? "Tap the amount." : "Tap the amount for a typical tooth."}{" "}
            One tap, no email.
          </p>

          {chips((n) => vote(n, firstTooth), phase === "submitting")}

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            {otherOpen ? (
              <form
                className="flex items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void vote(parseFloat(otherValue), firstTooth);
                }}
              >
                <label className="sr-only" htmlFor={`${headingId}-other`}>
                  Other amount in {CURRENCIES[currency].label}
                </label>
                <span className="text-muted-foreground">{CURRENCIES[currency].symbol}</span>
                <input
                  id={`${headingId}-other`}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={otherValue}
                  onChange={(e) => setOtherValue(e.target.value)}
                  className="w-24 rounded-lg border border-input bg-background px-3 py-1.5 text-foreground"
                  autoFocus
                />
                <Button type="submit" size="sm" disabled={phase === "submitting" || !otherValue}>
                  Submit
                </Button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setOtherOpen(true)}
                className="text-primary underline underline-offset-2 hover:no-underline"
              >
                Other amount
              </button>
            )}
            <button
              type="button"
              onClick={() => setMode(mode === "left" ? "planning" : "left")}
              className="text-muted-foreground underline underline-offset-2 hover:text-foreground"
            >
              {mode === "left" ? "No visit yet? Tell us what you're planning" : "Already had a visit? Tell us what she left"}
            </button>
            <label className="text-muted-foreground">
              <span className="sr-only">Currency</span>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as Currency)}
                className="bg-transparent underline underline-offset-2 cursor-pointer"
              >
                {(Object.keys(CURRENCIES) as Currency[]).map((c) => (
                  <option key={c} value={c}>
                    {CURRENCIES[c].label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Honeypot: hidden from people, filled in by bots. */}
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            className="absolute left-[-9999px] w-px h-px opacity-0"
          />

          {phase === "error" && (
            <p className="mt-3 text-sm text-destructive" role="alert">
              That didn't go through. Please try again.
            </p>
          )}
        </>
      ) : (
        <div aria-live="polite">
          <p id={headingId} className="flex items-center gap-2 font-display text-lg md:text-xl font-semibold text-foreground mb-2">
            <Check className="w-5 h-5 text-primary" aria-hidden="true" />
            {answeredBefore ? "You've answered our poll. Thank you!" : "Thank you! Your answer is in."}
          </p>
          <p className="text-foreground/85 leading-relaxed">
            {stats && stats.response_count >= MIN_RESPONSES_TO_SHOW ? (
              <>
                <strong>{stats.response_count}</strong> families have shared what they left
                {shownFirst ? " for a first tooth" : ""}, averaging{" "}
                <strong>{formatAmount(currency, stats.average_amount)}</strong>.{" "}
              </>
            ) : (
              <>We'll share what families leave here once more answers are in. </>
            )}
            <span className="text-muted-foreground">
              For reference, Delta Dental's 2026 poll puts the average at about {reference}
              {shownFirst ? " for a first tooth" : " per tooth"}.
            </span>
          </p>

          {followUp === "offer" || followUp === "submitting" ? (
            <div className="mt-4">
              <p className="text-sm font-medium text-foreground mb-2">One more? What did the first tooth get?</p>
              {chips((n) => vote(n, true, true), followUp === "submitting")}
            </div>
          ) : followUp === "done" ? (
            <p className="mt-3 text-sm text-muted-foreground">Got it, thank you.</p>
          ) : null}

          <div className="mt-5 p-4 rounded-xl bg-background border border-border flex flex-col sm:flex-row sm:items-center gap-4">
            <Award className="w-8 h-8 text-primary flex-shrink-0" aria-hidden="true" />
            <div className="flex-1">
              <p className="font-semibold text-foreground">
                {shownFirst ? "Next: make the first tooth a keepsake" : "Next: leave a certificate with the money"}
              </p>
              <p className="text-sm text-muted-foreground">
                Our free printable certificate names the quality the Tooth Fairy found inside the tooth.
                Kids keep it long after the money is spent.
              </p>
            </div>
            <Button variant="magical" size="sm" asChild className="flex-shrink-0">
              <a href={certificateHref} onClick={() => trackPollNextStep(page, "certificate")}>
                Get the free certificate
              </a>
            </Button>
          </div>
          {page !== CALCULATOR_PAGE && (
            <p className="mt-3 text-sm">
              <Link
                to={`/${CALCULATOR_PAGE}`}
                onClick={() => trackPollNextStep(page, "calculator")}
                className="text-primary underline underline-offset-2 hover:no-underline"
              >
                See what to leave by age
              </Link>
            </p>
          )}
        </div>
      )}
    </section>
  );
};

export default ToothFairyPoll;
