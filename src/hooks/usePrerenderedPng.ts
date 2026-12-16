import { useCallback, useEffect, useRef, type DependencyList, type RefObject } from "react";
import { dataUrlToBlob, isWebKit } from "@/lib/saveFile";

export interface CaptureOptions {
  backgroundColor: string;
  pixelRatio?: number;
  canvasWidth?: number;
  canvasHeight?: number;
}

/**
 * Captures `ref` to a PNG shortly after it settles, and again whenever `deps`
 * change, so a tap on Download or Share only has to await a finished promise.
 * That keeps the tap "fresh" enough for the phone's share sheet to open.
 *
 * skipFonts: the captured cards use Georgia and system-ui only. Without it,
 * html-to-image downloads and inlines every web font on the page (Fredoka,
 * Nunito) on each capture, which is slow on phones.
 */
export function usePrerenderedPng(
  ref: RefObject<HTMLElement>,
  getOptions: () => CaptureOptions,
  deps: DependencyList,
): () => Promise<Blob> {
  const pending = useRef<Promise<Blob> | null>(null);
  const optionsRef = useRef(getOptions);
  optionsRef.current = getOptions;

  const capture = useCallback(async (): Promise<Blob> => {
    const node = ref.current;
    if (!node) throw new Error("capture target not mounted");
    const { toPng } = await import("html-to-image");
    const opts = { ...optionsRef.current(), skipFonts: true };
    // Safari sometimes paints an incomplete first capture; the second is right.
    if (isWebKit()) await toPng(node, opts);
    return dataUrlToBlob(await toPng(node, opts));
  }, [ref]);

  useEffect(() => {
    pending.current = null;
    const t = setTimeout(() => {
      const p = capture();
      p.catch(() => {
        /* retried on tap */
      });
      pending.current = p;
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return useCallback(() => {
    if (!pending.current) pending.current = capture();
    // A failed background capture gets one more try when the person taps.
    pending.current = pending.current.catch(() => capture());
    return pending.current;
  }, [capture]);
}
