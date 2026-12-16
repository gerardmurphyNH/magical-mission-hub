import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Download, Copy, Check, Smartphone, Square } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import type { LetterType } from "@/lib/letters";
import { tidyQuality } from "@/lib/wallStories";
import { usePrerenderedPng } from "@/hooks/usePrerenderedPng";
import { canShareFile, downloadBlob, errorName, isAbort, isTouchDevice, saveFile } from "@/lib/saveFile";

interface ShareableLetterCardProps {
  letterType: LetterType;
  quality: string;
  /** The whole letter, exactly as on the printable ("Dear ...", paragraphs, sign-off). */
  letterBody: string;
  /** TO: "because ___". FROM: unused. Used for the caption. */
  reason?: string;
  /** TO: "please use it to help ___". FROM: "she used it to help ___". Used for the caption. */
  helpText: string;
}

type Format = "post" | "story";
type Platform = "instagram" | "facebook";

const SITE = "https://wigglytoothworkshop.com";
const HANDLE = "@wigglytoothworkshop";
/**
 * Printed on the image. Netlify redirects /letters to the letter maker with
 * utm_source=share_card, so anyone who types it from a shared picture (or taps
 * it as a Story link sticker) shows up in GA as share-card traffic.
 */
const SHORT_LINK = "wigglytoothworkshop.com/letters";

/** Caption link: tagged per platform so GA shows which network sent the visit. */
const trackedLink = (platform: Platform | "copy") =>
  `${SITE}/letters-to-the-tooth-fairy?utm_source=${platform}&utm_medium=social&utm_campaign=letter_card`;

// Pixel sizes for each format's on-screen preview. The capture scales them up
// to 1080px wide: 1080x1350 for a feed post (4:5), 1080x1920 for a Story (9:16).
// Story padding keeps text out of the top and bottom ~13% that Instagram and
// Facebook cover with the profile row and the reply bar.
// The whole letter has to fit, so the text starts at `story` px and shrinks to
// `minStory` at worst (the longest possible answers, on the narrowest phone,
// where the card is ~320px wide). Exported at 1080px wide, that floor is
// still ~28px type, readable on a phone.
const LAYOUT: Record<Format, { width: number; aspect: string; pad: string; story: number; minStory: number; quality: number; small: number; link: number }> = {
  post: { width: 400, aspect: "4 / 5", pad: "30px 30px 24px", story: 17, minStory: 8.5, quality: 15, small: 11, link: 14 },
  story: { width: 340, aspect: "9 / 16", pad: "80px 26px 80px", story: 17, minStory: 8.5, quality: 20, small: 11, link: 14 },
};

const InstagramIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" stroke="none" />
  </svg>
);
const FacebookIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12z" />
  </svg>
);

/**
 * The social version of a family's letter: a feed post (4:5) or an Instagram /
 * Facebook Story (9:16) showing the whole letter, the same words as the
 * printable. The caption uses the short version of the story.
 *
 * Every image carries a call to action and a short link back to the site, the
 * one "tag" that survives being reposted or screenshotted; the caption carries
 * a UTM-tagged link. GA events: letter_card_view (denominator),
 * letter_card_format_select, letter_card_share_click, letter_card_share
 * (native share sheet completed), letter_card_download {method},
 * letter_card_download_error {error}, letter_caption_copy.
 *
 * Sharing reality: Instagram and Facebook ignore text passed in from a website,
 * so the caption is always copied to the clipboard first. On phones the Web
 * Share API hands the image to the native sheet. On computers, Instagram gets a
 * download + caption, and Facebook opens its share dialog for a clickable,
 * tracked link post.
 */
const ShareableLetterCard = ({ letterType, quality, letterBody, reason, helpText }: ShareableLetterCardProps) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const storyRef = useRef<HTMLDivElement>(null);
  const [format, setFormat] = useState<Format>("post");
  const [busy, setBusy] = useState(false);
  const [storyFontSize, setStoryFontSize] = useState(LAYOUT.post.story);
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** Shown when a phone won't save the file: press and hold the picture instead. */
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);

  const L = LAYOUT[format];
  const base = { letter_type: letterType, quality, format };

  useEffect(() => {
    trackEvent("letter_card_view", { letter_type: letterType, quality });
    // Once per letter: the share rate is shares / views.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const storyLine =
    letterType === "to"
      ? `My tooth has ${tidyQuality(quality)} in it${reason ? ` because ${reason}` : ""}. Please use it to help ${helpText}.`
      : `My tooth held ${tidyQuality(quality)}. The Tooth Fairy used it to help ${helpText}, keeping the good going.`;

  const paragraphs = letterBody.split(/\n\n+/).map((p) => p.trim()).filter(Boolean);

  // The card is a fixed shape with overflow hidden: shrink the story text until
  // everything fits, never below the format's minimum.
  useLayoutEffect(() => {
    const card = cardRef.current;
    const story = storyRef.current;
    if (!card || !story) return;
    let size = L.story;
    story.style.fontSize = `${size}px`;
    while (card.scrollHeight > card.clientHeight + 1 && size > L.minStory) {
      size -= 0.5;
      story.style.fontSize = `${size}px`;
    }
    setStoryFontSize(size);
  }, [letterBody, format, L.story, L.minStory]);

  // Build the PNG before anyone taps, so Share and Download open instantly
  // (phones only allow the share sheet right after a tap).
  const getPng = usePrerenderedPng(
    cardRef,
    // Exact platform sizes (the preview's fractional height would round to 1918).
    () => ({ pixelRatio: 1, canvasWidth: 1080, canvasHeight: format === "story" ? 1920 : 1350, backgroundColor: "#191633" }),
    [format, letterBody, storyFontSize],
  );

  useEffect(() => () => {
    if (fallbackUrl) URL.revokeObjectURL(fallbackUrl);
  }, [fallbackUrl]);

  const caption = (platform: Platform | "copy") =>
    `${storyLine} 💫\n\nMake a free Tooth Fairy letter for your child: ${trackedLink(platform)}\n\n${HANDLE} #ToothFairy #ToothFairyLetter #LostTooth #WigglyToothWorkshop`;

  const copyCaption = async (platform: Platform | "copy") => {
    try {
      await navigator.clipboard.writeText(caption(platform));
      return true;
    } catch {
      return false;
    }
  };

  const fileName = `tooth-fairy-${format}.png`;
  const toFile = (blob: Blob) => new File([blob], fileName, { type: "image/png" });

  // Last resort on phones: show the picture itself to press and hold.
  const showFallback = (blob: Blob) => {
    setFallbackUrl(URL.createObjectURL(blob));
    setNote("Press and hold the picture below, then choose Save to Photos (or Download image).");
  };

  const share = async (platform: Platform) => {
    setError(null); setNote(null); setBusy(true);
    let blob: Blob | null = null;
    try {
      blob = await getPng();
      const file = toFile(blob);
      const copiedCaption = await copyCaption(platform);

      if (canShareFile(file)) {
        trackEvent("letter_card_share_click", { ...base, platform, method: "native" });
        if (copiedCaption) setNote("Caption copied: paste it in when you post.");
        await navigator.share({ files: [file] });
        trackEvent("letter_card_share", { ...base, platform });
        return;
      }

      if (platform === "facebook") {
        // Desktop: Facebook's share dialog makes a clickable link post to the
        // site, tagged so GA can see it. The picture is downloaded too, for
        // anyone who'd rather post the image.
        trackEvent("letter_card_share_click", { ...base, platform, method: "facebook_dialog" });
        window.open(
          `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(trackedLink("facebook"))}`,
          "fb-share",
          "width=640,height=560",
        );
        downloadBlob(blob, fileName);
        setNote(
          `Facebook's share window is open${copiedCaption ? " and the caption is copied" : ""}. Your picture downloaded too, if you'd rather post the image.`,
        );
        return;
      }

      trackEvent("letter_card_share_click", { ...base, platform, method: "download" });
      downloadBlob(blob, fileName);
      setNote(
        format === "story"
          ? `Story image saved${copiedCaption ? " and caption copied" : ""}. In Instagram, add it to your Story, then add a Link sticker with ${SHORT_LINK}.`
          : `Image saved${copiedCaption ? " and caption copied" : ""}. Open Instagram, add the image, and paste the caption.`,
      );
    } catch (e) {
      // AbortError = the person closed the share sheet; not an error.
      if (isAbort(e)) return;
      trackEvent("letter_card_share_error", { ...base, platform, error: errorName(e) });
      if (blob && isTouchDevice()) showFallback(blob);
      else setError("Couldn't make the image. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleDownload = async () => {
    setError(null); setNote(null); setBusy(true);
    let blob: Blob | null = null;
    try {
      blob = await getPng();
      const method = await saveFile(toFile(blob));
      trackEvent("letter_card_download", { ...base, method });
    } catch (e) {
      if (isAbort(e)) return;
      trackEvent("letter_card_download_error", { ...base, error: errorName(e) });
      if (blob && isTouchDevice()) showFallback(blob);
      else setError("Couldn't make the image. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleCopyCaption = async () => {
    if (await copyCaption("copy")) {
      setCopied(true);
      trackEvent("letter_caption_copy", base);
      setTimeout(() => setCopied(false), 2000);
    } else {
      setError("Couldn't copy the caption. Your browser may have blocked it.");
    }
  };

  const chooseFormat = (f: Format) => {
    if (f === format) return;
    setFormat(f);
    setNote(null);
    setFallbackUrl(null);
    trackEvent("letter_card_format_select", { letter_type: letterType, format: f });
  };

  const isStory = format === "story";

  return (
    <div className="flex flex-col items-center gap-5">
      {/* Format picker (not part of the image) */}
      <div role="radiogroup" aria-label="Image shape" className="inline-flex rounded-full border border-border p-1 bg-background">
        {([
          ["post", "Post", Square],
          ["story", "Story", Smartphone],
        ] as const).map(([f, label, Icon]) => (
          <button
            key={f}
            type="button"
            role="radio"
            aria-checked={format === f}
            onClick={() => chooseFormat(f)}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
              format === f ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      {/* The card (captured to PNG) */}
      <div
        ref={cardRef}
        className="relative w-full overflow-hidden flex flex-col justify-between"
        style={{
          maxWidth: L.width,
          aspectRatio: L.aspect,
          background: "linear-gradient(160deg, #221d45 0%, #191633 55%, #12102a 100%)",
          padding: L.pad,
          fontFamily: "Georgia, 'Times New Roman', serif",
          color: "#F5F3FF",
          textAlign: "left",
        }}
      >
        {[[12, 14], [82, 9], [68, 24], [26, 62], [90, 52], [46, 78], [8, 44], [74, 70]].map(([l, t], i) => (
          <span key={i} style={{ position: "absolute", left: `${l}%`, top: `${t}%`, width: 3, height: 3, borderRadius: "9999px", background: "#FBBF24", opacity: 0.7 }} />
        ))}
        {isStory && (
          <span
            aria-hidden="true"
            style={{ position: "absolute", right: 30, top: 26, width: 40, height: 40, borderRadius: "9999px", boxShadow: "inset -12px -4px 0 0 #FBBF24", transform: "rotate(-20deg)", opacity: 0.9 }}
          />
        )}

        <p style={{ position: "relative", zIndex: 1, fontSize: L.small + 1, letterSpacing: 2, textTransform: "uppercase", color: "#C9C2F0", margin: 0, fontFamily: "system-ui, sans-serif" }}>
          {letterType === "to" ? "A Letter to the Tooth Fairy" : "A Letter from the Tooth Fairy"}
        </p>

        <div style={{ position: "relative", zIndex: 1, flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", padding: "10px 0" }}>
          {isStory && <p style={{ fontSize: L.quality, color: "#FBBF24", margin: "0 0 12px", lineHeight: 1.15 }}>{quality}</p>}
          <div ref={storyRef} style={{ fontSize: storyFontSize, lineHeight: 1.45, color: "#F5F3FF" }}>
            {paragraphs.map((para, i) => (
              <p key={i} style={{ margin: i === 0 ? 0 : "0.6em 0 0", whiteSpace: "pre-line" }}>{para}</p>
            ))}
          </div>
        </div>

        {/* The call to action and link back: the part that brings new families. */}
        <div
          style={{
            position: "relative",
            zIndex: 1,
            fontFamily: "system-ui, sans-serif",
            borderTop: "1px solid rgba(201,194,240,0.25)",
            paddingTop: 12,
            textAlign: isStory ? "center" : "left",
          }}
        >
          <p style={{ fontSize: L.small, color: "#C9C2F0", margin: "0 0 3px" }}>Make your child&rsquo;s free Tooth Fairy letter</p>
          <p style={{ fontSize: L.link, color: "#FBBF24", fontWeight: 700, margin: 0 }}>{SHORT_LINK}</p>
          {isStory && <p style={{ fontSize: L.small - 1, color: "#C9C2F0", margin: "6px 0 0" }}>{HANDLE}</p>}
        </div>
      </div>

      {/* Actions (not part of the image) */}
      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => share("instagram")}
          disabled={busy}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          <InstagramIcon />
          {busy ? "Preparing…" : isStory ? "Instagram Story" : "Instagram"}
        </button>
        <button
          type="button"
          onClick={() => share("facebook")}
          disabled={busy}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1877F2] text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          <FacebookIcon />
          {isStory ? "Facebook Story" : "Facebook"}
        </button>
        <button
          type="button"
          onClick={handleDownload}
          disabled={busy}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary text-secondary-foreground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          Download
        </button>
        <button
          type="button"
          onClick={handleCopyCaption}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border text-foreground text-sm font-medium hover:bg-secondary/50 transition-colors"
        >
          {copied ? <Check className="w-4 h-4 text-primary" /> : <Copy className="w-4 h-4" />}
          {copied ? "Copied!" : "Copy caption"}
        </button>
      </div>
      <p className="text-xs text-muted-foreground text-center max-w-sm">
        {isStory
          ? `Stories are where most families share. On Instagram, add a Link sticker with ${SHORT_LINK} so friends can make their own.`
          : "On a phone, Instagram and Facebook open straight from your share menu. On a computer, download the picture and post it in the app."}{" "}
        Your child&rsquo;s name only appears if you entered it.
      </p>
      {note && <p className="text-sm text-foreground text-center max-w-sm" role="status">{note}</p>}
      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
      {fallbackUrl && (
        <img
          src={fallbackUrl}
          alt="Your Tooth Fairy letter as a picture. Press and hold to save it."
          className="w-full rounded-lg border border-border"
          style={{ maxWidth: L.width }}
        />
      )}
    </div>
  );
};

export default ShareableLetterCard;
