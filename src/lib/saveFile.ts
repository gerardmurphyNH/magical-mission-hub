/**
 * Saving generated images and PDFs in a way that works on phones.
 *
 * Why this exists: the letter maker used to build the image on tap and then
 * click a hidden <a download> with a data: URL. On iPhones that either did
 * nothing or dropped the file into the Files app's Downloads folder, where
 * nobody looks. On phones we now hand the file to the native share sheet
 * ("Save Image", "Save to Files", "Print"); on computers it's a normal
 * download from a blob URL.
 *
 * The share sheet only opens straight after a tap (Safari allows roughly a
 * second), so callers should render the file before the tap - see
 * `useCapture` callers - and only await an already-finished promise on click.
 */

export type SaveMethod = "share_sheet" | "download";

/** Phones and tablets: anything whose main pointer is a finger. */
export const isTouchDevice = (): boolean =>
  typeof window !== "undefined" && !!window.matchMedia?.("(pointer: coarse)").matches;

/** Safari, desktop or iOS (every iOS browser is WebKit underneath). */
export const isWebKit = (): boolean =>
  typeof navigator !== "undefined" &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) || /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent));

export const dataUrlToBlob = async (dataUrl: string): Promise<Blob> => (await fetch(dataUrl)).blob();

export const canShareFile = (file: File): boolean => {
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  return typeof nav.share === "function" && !!nav.canShare && nav.canShare({ files: [file] });
};

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.rel = "noopener";
  // Firefox ignores clicks on links that aren't in the document.
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/**
 * Phones: the share sheet. Computers (or phones that can't share files): a
 * download. Rejects with an AbortError if the person closes the sheet, and
 * with NotAllowedError if the browser decided the tap was too long ago -
 * callers show the image to press-and-hold in that case.
 */
export async function saveFile(file: File): Promise<SaveMethod> {
  if (isTouchDevice() && canShareFile(file)) {
    await navigator.share({ files: [file] });
    return "share_sheet";
  }
  downloadBlob(file, file.name);
  return "download";
}

export const isAbort = (e: unknown): boolean => e instanceof DOMException && e.name === "AbortError";
export const errorName = (e: unknown): string => (e instanceof Error ? e.name : "unknown");
