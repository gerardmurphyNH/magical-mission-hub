import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Download, FileText, Image as ImageIcon } from "lucide-react";
import { trackEvent } from "@/lib/analytics";
import type { LetterType } from "@/lib/letters";
import { usePrerenderedPng } from "@/hooks/usePrerenderedPng";
import { errorName, isAbort, isTouchDevice, saveFile } from "@/lib/saveFile";

interface LetterheadGeneratorProps {
  letterType: LetterType;
  letterBody: string;
  childFirstName?: string;
  /** first-tooth | goodbye | late, when opened from a matching printable */
  occasion?: string;
}

const MASTHEAD: Record<LetterType, string> = {
  to: "To the Tooth Fairy",
  from: "From the Tooth Fairy",
};

/**
 * Renders a portrait, print-ready letterhead (8.5x11 aspect) and lets the
 * parent download it as a PDF or JPG. Built the same way as ShareableLetterCard
 * — an HTML template captured with html-to-image — but the PDF is produced by
 * embedding that same high-resolution capture into a single jsPDF page sized
 * to a US Letter sheet, so what prints matches what's on screen exactly.
 */
const LetterheadGenerator = ({ letterType, letterBody, childFirstName, occasion }: LetterheadGeneratorProps) => {
  const pageRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState<"pdf" | "jpg" | null>(null);
  // The frame is a fixed letter shape with overflow hidden, so long answers used
  // to push the ending and footer off the page (and out of the PDF/JPG). Shrink
  // the body text in small steps until everything fits, never below 11px.
  const [bodyFontSize, setBodyFontSize] = useState(15);
  const [error, setError] = useState<string | null>(null);
  /** Shown when a phone won't save the file: press and hold the picture instead. */
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const paragraphs = letterBody.split(/\n\n+/).map((p) => p.trim()).filter(Boolean);
  const today = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

  useLayoutEffect(() => {
    const inner = innerRef.current;
    const body = bodyRef.current;
    if (!inner || !body) return;
    let size = 15;
    body.style.fontSize = `${size}px`;
    while (inner.scrollHeight > inner.clientHeight + 1 && size > 11) {
      size -= 0.5;
      body.style.fontSize = `${size}px`;
    }
    setBodyFontSize(size);
  }, [letterBody]);

  // Built before anyone taps, so the phone's share sheet (Save Image, Save to
  // Files, Print) can open straight from the tap. ~1700px wide for printing.
  const getPng = usePrerenderedPng(
    pageRef,
    () => ({ pixelRatio: Math.max(2, 1700 / (pageRef.current?.offsetWidth || 480)), backgroundColor: "#FBF9FF" }),
    [letterBody, bodyFontSize],
  );

  // The PDF is built from that same picture, ahead of time for the same reason.
  const pdfRef = useRef<{ key: string; promise: Promise<Blob> } | null>(null);
  const getPdf = () => {
    const key = `${letterBody}|${bodyFontSize}`;
    if (pdfRef.current?.key !== key) {
      const promise = getPng().then(async (png) => {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(r.result as string);
          r.onerror = () => reject(r.error);
          r.readAsDataURL(png);
        });
        const img = new Image();
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error("image load failed"));
          img.src = dataUrl;
        });
        const { jsPDF } = await import("jspdf");
        const doc = new jsPDF({ orientation: "portrait", unit: "in", format: "letter" });
        // Fit the capture to a full 8.5x11 page, preserving aspect ratio.
        const pageW = 8.5, pageH = 11;
        const imgRatio = img.width / img.height;
        let w = pageW, h = pageW / imgRatio;
        if (h > pageH) { h = pageH; w = pageH * imgRatio; }
        // JPEG inside the PDF: ~1 MB instead of ~11 MB for the PNG, which
        // matters when it's being saved or sent from a phone.
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        canvas.getContext("2d")!.drawImage(img, 0, 0);
        doc.addImage(canvas.toDataURL("image/jpeg", 0.9), "JPEG", (pageW - w) / 2, (pageH - h) / 2, w, h);
        return doc.output("blob");
      });
      promise.catch(() => {
        pdfRef.current = null;
      });
      pdfRef.current = { key, promise };
    }
    return pdfRef.current.promise;
  };
  useEffect(() => {
    const t = setTimeout(() => getPdf().catch(() => {}), 1200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [letterBody, bodyFontSize]);

  useEffect(() => () => {
    if (fallbackUrl) URL.revokeObjectURL(fallbackUrl);
  }, [fallbackUrl]);

  const baseName = `letter-${letterType}-the-tooth-fairy`;
  const occasionLabel = occasion ?? "standard";

  const handleDownload = async (kind: "pdf" | "jpg") => {
    setError(null);
    setNote(null);
    setBusy(kind);
    let png: Blob | null = null;
    try {
      const file =
        kind === "pdf"
          ? new File([await getPdf()], `${baseName}.pdf`, { type: "application/pdf" })
          : new File([(png = await getPng())], `${baseName}.png`, { type: "image/png" });
      const method = await saveFile(file);
      trackEvent("letterhead_download", { letter_type: letterType, file_type: kind === "pdf" ? "pdf" : "image", occasion: occasionLabel, method });
    } catch (e) {
      if (isAbort(e)) return;
      trackEvent("letterhead_download_error", { letter_type: letterType, file_type: kind === "pdf" ? "pdf" : "image", error: errorName(e) });
      if (isTouchDevice()) {
        try {
          png = png ?? (await getPng());
          setFallbackUrl(URL.createObjectURL(png));
          setNote("Press and hold the letter below, then choose Save to Photos (or Download image). You can print it from Photos.");
          return;
        } catch {
          /* fall through to the error */
        }
      }
      setError(kind === "pdf" ? "Couldn't create the PDF. Please try again." : "Couldn't create the image. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col items-center gap-5">
      {/* The letterhead (captured to PNG/PDF) */}
      <div
        ref={pageRef}
        className="relative w-full max-w-[480px] overflow-hidden"
        style={{ aspectRatio: "8.5 / 11", background: "#FBF9FF", fontFamily: "Georgia, 'Times New Roman', serif" }}
      >
        {/* Decorative double border */}
        <div style={{ position: "absolute", inset: 18, border: "2px solid #C9A227", pointerEvents: "none" }} />
        <div style={{ position: "absolute", inset: 24, border: "1px solid #D9C68A", pointerEvents: "none" }} />

        {/* subtle stars in the margin */}
        {[[6, 8], [94, 10], [6, 92], [94, 90], [50, 5]].map(([l, t], i) => (
          <span key={i} style={{ position: "absolute", left: `${l}%`, top: `${t}%`, fontSize: 14, color: "#C9A227" }}>✦</span>
        ))}

        <div ref={innerRef} className="relative h-full flex flex-col" style={{ padding: "56px 46px 40px" }}>
          <p style={{ textAlign: "center", fontSize: 12, letterSpacing: 3, textTransform: "uppercase", color: "#8B6F1A", marginBottom: 6 }}>
            ✨ {MASTHEAD[letterType]} ✨
          </p>
          <div style={{ borderBottom: "1px solid #D9C68A", margin: "0 auto 28px", width: "60%" }} />

          <div ref={bodyRef} className="flex-1" style={{ color: "#2A2540", fontSize: bodyFontSize, lineHeight: 1.85 }}>
            {paragraphs.map((p, i) => (
              <p key={i} style={{ margin: "0 0 1.07em" }}>{p}</p>
            ))}
          </div>

          <div style={{ borderTop: "1px solid #D9C68A", paddingTop: 12, display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <span style={{ fontSize: 10, color: "#8B6F1A", fontFamily: "system-ui, sans-serif" }}>wigglytoothworkshop.com</span>
            <span style={{ fontSize: 10, color: "#8B6F1A", fontFamily: "system-ui, sans-serif" }}>{today}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => handleDownload("pdf")}
          disabled={busy !== null}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          <FileText className="w-4 h-4" />
          {busy === "pdf" ? "Preparing…" : "Download PDF"}
        </button>
        <button
          type="button"
          onClick={() => handleDownload("jpg")}
          disabled={busy !== null}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary text-secondary-foreground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          <ImageIcon className="w-4 h-4" />
          {busy === "jpg" ? "Preparing…" : "Download Image"}
        </button>
      </div>
      <p className="text-xs text-muted-foreground text-center max-w-xs">
        Print at home on standard letter paper{childFirstName ? ` for ${childFirstName}` : ""}, or keep the digital copy as a keepsake.
      </p>
      {note && <p className="text-sm text-foreground text-center max-w-sm" role="status">{note}</p>}
      {error && <p className="text-sm text-destructive">{error}</p>}
      {fallbackUrl && (
        <img
          src={fallbackUrl}
          alt="Your Tooth Fairy letter as a picture. Press and hold to save it."
          className="w-full max-w-[480px] rounded-lg border border-border"
        />
      )}
    </div>
  );
};

export default LetterheadGenerator;
