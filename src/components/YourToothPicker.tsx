import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Mail, Play, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { trackEvent } from "@/lib/analytics";
import { QUALITIES, usesForCustom } from "@/lib/qualities";
import { tidyQuality } from "@/lib/wallStories";

const CUSTOM = "custom";

/**
 * "What would she do with your tooth?": pick the quality in the tooth, see
 * three small things the Tooth Fairy might do with it, then take it into a
 * letter or watch the short.
 *
 * Every result is in the page's HTML and only hidden until picked, so search
 * engines read the same text visitors can reach.
 *
 * GA: tooth_quality_select {quality}, tooth_quality_letter_click,
 * tooth_quality_video_click. Typed qualities are reported as "custom" only.
 */
const YourToothPicker = ({ videoAnchorId }: { videoAnchorId: string }) => {
  const [picked, setPicked] = useState<string | null>(null);
  const [custom, setCustom] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const customTracked = useRef(false);
  const id = useId();

  useEffect(() => {
    if (picked === CUSTOM) inputRef.current?.focus();
  }, [picked]);

  const pick = (name: string) => {
    if (name === picked) return;
    setPicked(name);
    if (name !== CUSTOM) trackEvent("tooth_quality_select", { quality: name });
  };

  const onCustom = (v: string) => {
    setCustom(v);
    if (v.trim().length >= 3 && !customTracked.current) {
      customTracked.current = true;
      trackEvent("tooth_quality_select", { quality: CUSTOM });
    }
  };

  const customQuality = tidyQuality(custom);
  const chip = (on: boolean) =>
    `px-3.5 py-2 rounded-full text-sm font-medium border transition-colors ${
      on ? "bg-primary text-primary-foreground border-primary" : "bg-background text-foreground border-border hover:border-primary/50"
    }`;

  const result = (key: string, quality: string, uses: readonly string[], grew?: string) => {
    const gaQuality = key === CUSTOM ? CUSTOM : key;
    return (
      <div key={key} hidden={picked !== key} className="mt-6 pt-6 border-t border-border">
        <h3 className="font-display text-xl font-bold text-foreground mb-1 break-words">Your tooth holds {quality}</h3>
        {grew && <p className="text-muted-foreground leading-relaxed">It grew every time you {grew}.</p>}
        <p className="text-foreground font-medium mt-4 mb-3">The Tooth Fairy might use a little of it to help&hellip;</p>
        <ul className="space-y-2.5">
          {uses.map((use) => (
            <li key={use} className="flex gap-3 text-foreground leading-relaxed">
              <Sparkles className="w-4 h-4 text-primary shrink-0 mt-1" aria-hidden="true" />
              <span className="min-w-0 break-words">{use}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-col sm:flex-row gap-3 mt-6">
          <Button variant="magical" asChild>
            <Link
              to={`/letters-to-the-tooth-fairy?type=from&quality=${encodeURIComponent(quality)}`}
              rel="nofollow"
              onClick={() => trackEvent("tooth_quality_letter_click", { quality: gaQuality })}
            >
              <Mail className="w-4 h-4" /> Put it in a letter from her
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <a href={`#${videoAnchorId}`} onClick={() => trackEvent("tooth_quality_video_click", { quality: gaQuality })}>
              <Play className="w-4 h-4" /> See how she does it
            </a>
          </Button>
        </div>
      </div>
    );
  };

  return (
    <section id="your-tooth" aria-labelledby={`${id}-h`} className="my-8 rounded-2xl border border-border bg-secondary/40 p-5 sm:p-7 scroll-mt-24">
      <h2 id={`${id}-h`} className="font-display text-2xl font-bold text-foreground mb-2">
        What would she do with your tooth?
      </h2>
      <p className="text-muted-foreground leading-relaxed mb-4">Choose the quality that grew inside it.</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Quality in your tooth">
        {QUALITIES.map((q) => (
          <button key={q.name} type="button" aria-pressed={picked === q.name} onClick={() => pick(q.name)} className={chip(picked === q.name)}>
            {q.name}
          </button>
        ))}
        <button type="button" aria-pressed={picked === CUSTOM} onClick={() => pick(CUSTOM)} className={chip(picked === CUSTOM)}>
          Something else
        </button>
      </div>
      {picked === CUSTOM && (
        <input
          ref={inputRef}
          type="text"
          value={custom}
          onChange={(e) => onCustom(e.target.value)}
          maxLength={40}
          autoCapitalize="none"
          aria-label="Type the quality in your tooth"
          placeholder="wonder, gratitude, loyalty…"
          className="mt-3 w-full rounded-lg border border-border bg-background px-4 py-2.5 text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary"
        />
      )}
      <div aria-live="polite">
        {QUALITIES.map((q) => result(q.name, q.name.toLowerCase(), q.uses, q.grew))}
        {picked === CUSTOM && customQuality.length >= 3 && result(CUSTOM, customQuality, usesForCustom(customQuality))}
      </div>
    </section>
  );
};

export default YourToothPicker;
