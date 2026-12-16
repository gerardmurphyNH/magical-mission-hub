import { useEffect } from "react";
import { isTouchDevice } from "@/lib/saveFile";

/** Room above the field for the sticky header, plus the line that introduces the field. */
const TOP_ROOM = 150;
const BOTTOM_ROOM = 16;
const TYPED = /^(?:text|email|search|tel|url|number|password)$/;

const isTextField = (el: EventTarget | null): el is HTMLElement =>
  el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && TYPED.test(el.type));

/**
 * On phones, checks once the keyboard has finished opening that the field
 * being typed in can actually be seen, and scrolls to it if not. Does nothing
 * when the browser already got it right, or if the person scrolls first.
 */
const KeepFieldInView = () => {
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv || !isTouchDevice()) return;

    let field: HTMLElement | null = null;
    let timer: ReturnType<typeof setTimeout>;

    const stop = () => {
      field = null;
      clearTimeout(timer);
    };
    const check = () => {
      const el = field;
      stop();
      if (!el || document.activeElement !== el) return;
      const { top, bottom } = el.getBoundingClientRect();
      const viewTop = vv.offsetTop;
      const viewBottom = vv.offsetTop + vv.height;
      const header = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
      if (top >= Math.max(viewTop, header) && bottom <= viewBottom - BOTTOM_ROOM) return;
      window.scrollBy({ top: top - viewTop - TOP_ROOM, behavior: "instant" });
    };
    // The keyboard and the browser's own scrolling both take a moment: wait
    // for them to go quiet before judging where the field ended up.
    const settle = () => {
      if (!field) return;
      clearTimeout(timer);
      timer = setTimeout(check, 250);
    };
    const onFocus = (e: FocusEvent) => {
      stop();
      if (!isTextField(e.target)) return;
      field = e.target;
      timer = setTimeout(check, 500);
    };

    document.addEventListener("focusin", onFocus);
    document.addEventListener("focusout", stop);
    document.addEventListener("touchmove", stop, { passive: true });
    vv.addEventListener("resize", settle);
    window.addEventListener("scroll", settle, { passive: true });
    return () => {
      stop();
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("focusout", stop);
      document.removeEventListener("touchmove", stop);
      vv.removeEventListener("resize", settle);
      window.removeEventListener("scroll", settle);
    };
  }, []);

  return null;
};

export default KeepFieldInView;
