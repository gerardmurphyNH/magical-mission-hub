import { useEffect, type RefObject } from "react";
import { trackEvent, trackVideoComplete, trackVideoPlay, trackVideoProgress } from "@/lib/analytics";

type Player = InstanceType<Window["YT"]["Player"]>;

// Every tracked iframe on the page waits on the one global API-ready callback.
const pending: Array<() => void> = [];

function whenApiReady(cb: () => void) {
  if (window.YT?.Player) return cb();
  pending.push(cb);
  if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
    window.onYouTubeIframeAPIReady = () => pending.splice(0).forEach((f) => f());
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(script);
  }
}

interface Options {
  /** Where the player sits, for GA (e.g. "watch_page", "homepage_hero"). */
  location: string;
  /**
   * Fire `video_play` on the first real play. Facade players (LiteYouTube)
   * already fire it on the click that loads them, so they leave this off; the
   * /watch page's always-on iframe has no click to hook, so it turns it on.
   */
  playOnFirstStart?: boolean;
}

/**
 * GA tracking for a YouTube iframe that was loaded with enablejsapi=1:
 * video_start once per player, 25/50/75% progress, and video_complete.
 */
export function useYouTubeTracking(
  iframeRef: RefObject<HTMLIFrameElement>,
  videoId: string,
  enabled: boolean,
  { location, playOnFirstStart = false }: Options,
) {
  useEffect(() => {
    if (!enabled) return;
    let player: Player | null = null;
    let timer: ReturnType<typeof setInterval> | null = null;
    let started = false;
    const milestones = new Set<number>();
    const stopTimer = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };

    whenApiReady(() => {
      if (!iframeRef.current) return;
      player = new window.YT.Player(iframeRef.current, {
        events: {
          onStateChange: ({ data }) => {
            const { PLAYING, PAUSED, ENDED, BUFFERING } = window.YT.PlayerState;
            if (data === PLAYING) {
              if (!started) {
                started = true;
                trackVideoPlay(videoId, location);
                if (playOnFirstStart) trackEvent("video_play", { location, video_id: videoId });
              }
              stopTimer();
              timer = setInterval(() => {
                if (!player?.getCurrentTime || !player?.getDuration) return;
                const pct = Math.round((player.getCurrentTime() / player.getDuration()) * 100);
                for (const m of [25, 50, 75]) {
                  if (pct >= m && !milestones.has(m)) {
                    milestones.add(m);
                    trackVideoProgress(videoId, m);
                  }
                }
              }, 5000);
            } else if (data === ENDED) {
              trackVideoComplete(videoId);
              stopTimer();
            } else if (data === PAUSED || data === BUFFERING) {
              stopTimer();
            }
          },
        },
      });
    });

    return stopTimer;
  }, [enabled, videoId, location, playOnFirstStart, iframeRef]);
}
