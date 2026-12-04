import { useId, useState } from "react";
import { Mail, Check } from "lucide-react";
import { joinWorkshop } from "@/lib/workshop";
import { trackEvent } from "@/lib/analytics";
import { optInPrechecked } from "@/lib/consent";

interface EmailItToMeProps {
  /** File stem in /public/downloads, e.g. "tooth-fairy-goodbye-letter". Must be on the function's allowlist. */
  printable: string;
  /** GA label for where the button sits, e.g. "letter_hero". */
  page: string;
  /** "dark" for night-sky sections, "light" elsewhere. */
  tone?: "light" | "dark";
  /** Trigger text. */
  label?: string;
  className?: string;
}

/**
 * "Email it to me": most visitors are on phones, and printing from a phone is
 * a pain. This sends them links to the printable so they can print it later.
 * The Workshop opt-in is a separate box (ticked by default only for US
 * visitors, see lib/consent) - the email itself is a one-time send, not a
 * signup.
 */
const EmailItToMe = ({ printable, page, tone = "light", label = "Email it to me to print later", className = "" }: EmailItToMeProps) => {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [join, setJoin] = useState(false);
  const [honeypot, setHoneypot] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const id = useId();

  const dark = tone === "dark";
  const muted = dark ? "text-starlight/75" : "text-muted-foreground";

  const openForm = () => {
    setJoin(optInPrechecked());
    setOpen(true);
    trackEvent("printable_email_open", { printable, page });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    setStatus("sending");
    try {
      const res = await fetch("/.netlify/functions/email-printable", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), printable, page, honeypot }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        trackEvent("printable_email_error", { printable, page, status: res.status });
        setError(body.error || "We couldn't send that. Please try again, or download it instead.");
        setStatus("idle");
        return;
      }
      if (join) {
        try {
          await joinWorkshop({ email: email.trim(), source: `email_printable_${page}`, honeypot });
        } catch {
          /* the printable was sent; a failed opt-in shouldn't undo that */
        }
      }
      trackEvent("printable_email_sent", { printable, page, joined: join });
      setStatus("sent");
    } catch {
      trackEvent("printable_email_error", { printable, page, status: 0 });
      setError("We couldn't send that. Please try again, or download it instead.");
      setStatus("idle");
    }
  };

  if (status === "sent") {
    return (
      <p className={`flex items-center gap-2 text-sm ${dark ? "text-starlight" : "text-foreground"} ${className}`} role="status">
        <Check className="w-4 h-4 text-primary shrink-0" />
        Sent. It should be in your inbox in a minute{join ? ", along with a welcome to the Workshop" : ""}.
      </p>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={openForm}
        className={`inline-flex items-center gap-2 text-sm font-medium underline underline-offset-4 ${
          dark ? "text-starlight/90 hover:text-starlight" : "text-primary hover:opacity-80"
        } ${className}`}
      >
        <Mail className="w-4 h-4" /> {label}
      </button>
    );
  }

  return (
    <form onSubmit={submit} className={`w-full max-w-md text-left ${className}`} noValidate>
      <label htmlFor={`${id}-email`} className={`block text-sm font-medium mb-1.5 ${dark ? "text-starlight" : "text-foreground"}`}>
        Where should we send it?
      </label>
      <div className="flex gap-2">
        <input
          id={`${id}-email`}
          type="email"
          inputMode="email"
          autoComplete="email"
          autoFocus
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          maxLength={200}
          className="flex-1 min-w-0 rounded-full border border-border bg-background px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary"
        />
        <button
          type="submit"
          disabled={status === "sending"}
          className="shrink-0 rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:opacity-50"
        >
          {status === "sending" ? "Sending…" : "Send"}
        </button>
      </div>
      {/* Honeypot: hidden from people, irresistible to bots. */}
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={honeypot}
        onChange={(e) => setHoneypot(e.target.value)}
        className="hidden"
        name="website"
      />
      <label className={`flex items-start gap-2 mt-2.5 text-xs leading-relaxed cursor-pointer ${muted}`}>
        <input
          type="checkbox"
          checked={join}
          onChange={(e) => setJoin(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary"
        />
        Also join the Workshop: new stories and printables, sent rarely. Unsubscribe anytime.
      </label>
      <p className={`mt-1.5 text-xs ${muted}`}>One email with the links. Nothing else unless the box is ticked.</p>
      {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
    </form>
  );
};

export default EmailItToMe;
