import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useReducer, useRef, useState, type CSSProperties } from "react";
import { getSessionMusic, resetSessionMusic } from "@/lib/console-audio";
import {
  consoleReducer,
  initialState,
  sections,
  type ConsoleAction,
  type Direction,
  type Screen,
} from "@/lib/console-state";
import intro from "@/assets/intro.mp4.asset.json";
import entry from "@/assets/entry.mp4.asset.json";
import menu from "@/assets/menu.mp4.asset.json";
import introPoster from "@/assets/intro-poster.png.asset.json";
import entryPoster from "@/assets/entry-poster.png.asset.json";
import menuPoster from "@/assets/menu-poster.png.asset.json";
import introStill from "@/assets/intro-still.png.asset.json";
import menuStill from "@/assets/menu-still.png.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Atamın Atası — интерактивное меню" },
      {
        name: "description",
        content:
          "Интерактивное меню Atamın Atası в виде ретроконсоли: нажмите A, чтобы войти, и выберите раздел меню.",
      },
      { property: "og:title", content: "Atamın Atası — интерактивное меню" },
      {
        property: "og:description",
        content:
          "Интерактивное меню Atamın Atası в виде ретроконсоли: нажмите A, чтобы войти, и выберите раздел меню.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const screens: ReadonlyArray<{
  name: Screen;
  src: string;
  fallbackSrc?: string;
  poster: string;
}> = [
  {
    name: "boot",
    src: "/assets/aistudio/splash_screen_8df83e80.mp4",
    poster: "/assets/aistudio/splash_screen_poster.png",
  },
  { name: "intro", src: intro.url, poster: introPoster.url },
  { name: "entry", src: entry.url, poster: entryPoster.url },
  { name: "menu", src: menu.url, poster: menuPoster.url },
  {
    name: "soup",
    src: "/assets/aistudio/soup_screen.mp4",
    fallbackSrc: "/assets/aistudio/soup_screen_51be8954.MOV",
    poster: "/assets/aistudio/soup_screen_poster.png",
  },
];
const rows = [164, 244, 323, 398, 473, 546];
function rectangle(x: number, y: number, width: number, height: number): CSSProperties {
  return {
    left: `${x / 5.4}%`,
    top: `${y / 9.6}%`,
    width: `${width / 5.4}%`,
    height: `${height / 9.6}%`,
  };
}
const directions: { direction: Direction; label: string; box: CSSProperties }[] = [
  { direction: "up", label: "Вверх", box: rectangle(88, 702, 84, 70) },
  { direction: "down", label: "Вниз", box: rectangle(88, 838, 84, 70) },
  { direction: "left", label: "Влево", box: rectangle(16, 771, 79, 72) },
  { direction: "right", label: "Вправо", box: rectangle(165, 771, 74, 72) },
];
function Index() {
  const [state, dispatch] = useReducer(consoleReducer, initialState);
  const [hydrated, setHydrated] = useState(false);
  const [loaded, setLoaded] = useState<Partial<Record<Screen, boolean>>>({});
  const [failed, setFailed] = useState<Screen | null>(null);
  const [blocked, setBlocked] = useState(false);
  const videos = useRef<Partial<Record<Screen, HTMLVideoElement>>>({});
  const session = useRef(state);
  session.current = state;
  const menuReady = state.screen === "menu" && state.ended;
  const showFailedNotice = failed === state.screen;
  const showBlockedNotice = blocked && state.screen !== "boot" && state.screen !== "intro";

  const resumeActiveVideo = () => {
    const active = videos.current[session.current.screen];
    if (!active || session.current.ended) return;
    active.muted = true;
    if (active.paused && !active.ended) {
      void active
        .play()
        .then(() => setBlocked(false))
        .catch(() => setBlocked(true));
    }
  };

  useEffect(() => {
    setHydrated(true);
    setLoaded((current) => {
      const next = { ...current };
      let changed = false;
      for (const { name } of screens) {
        const video = videos.current[name];
        if (video && video.readyState >= 2 && !next[name]) {
          next[name] = true;
          changed = true;
        }
      }
      return changed ? next : current;
    });
    const music = getSessionMusic();
    music.start();
    const unlock = () => {
      music.unlock();
      resumeActiveVideo();
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      resetSessionMusic();
    };
  }, []);

  useEffect(() => {
    setBlocked(false);
    setFailed(null);
    const screen = state.screen;
    const restart = state.restart;
    for (const [name, video] of Object.entries(videos.current)) {
      if (!video || name === screen) continue;
      video.pause();
      video.muted = true;
    }
    const active = videos.current[screen];
    if (!active || session.current.ended) {
      active?.pause();
      return;
    }
    active.currentTime = 0;
    active.muted = true;
    void active.play().catch((error: unknown) => {
      if (session.current.screen !== screen || session.current.restart !== restart) return;
      if (error instanceof DOMException && error.name === "AbortError") return;
      setBlocked(true);
    });
  }, [state.screen, state.restart]);

  const act = (action: ConsoleAction) => {
    getSessionMusic().unlock();
    if (
      blocked ||
      (state.screen !== "boot" && state.screen !== "intro" && videos.current[state.screen]?.paused)
    ) {
      resumeActiveVideo();
    }
    dispatch(action);
  };

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const code = event.code;
      const key = event.key.toLowerCase();
      let action: ConsoleAction | null = null;
      if (
        code === "KeyA" ||
        key === "a" ||
        code === "Enter" ||
        code === "NumpadEnter" ||
        key === "enter"
      ) {
        action = { type: "confirm" };
      } else if (code === "KeyB" || key === "b" || code === "Escape" || key === "escape") {
        action = { type: "reset" };
      } else {
        const directionByCode: Partial<Record<string, Direction>> = {
          ArrowUp: "up",
          ArrowDown: "down",
          ArrowLeft: "left",
          ArrowRight: "right",
        };
        const directionByKey: Partial<Record<string, Direction>> = {
          arrowup: "up",
          arrowdown: "down",
          arrowleft: "left",
          arrowright: "right",
        };
        const found = directionByCode[code] ?? directionByKey[key];
        if (found) action = { type: "move", direction: found };
      }
      if (!action) return;
      event.preventDefault();
      if (event.repeat && (action.type === "confirm" || action.type === "reset")) return;
      getSessionMusic().unlock();
      if (session.current.screen !== "boot" && session.current.screen !== "intro") {
        resumeActiveVideo();
      }
      dispatch(action);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  const retry = () => {
    getSessionMusic().unlock();
    const active = videos.current[state.screen];
    if (!active) return;
    setFailed(null);
    setBlocked(false);
    active.muted = true;
    if (active.error) active.load();
    void active
      .play()
      .then(() => setBlocked(false))
      .catch(() => setBlocked(true));
  };

  return (
    <main className="console-page" aria-label="Интерактивная консоль Atamın Atası">
      <div
        className="console"
        data-testid="console"
        data-screen={state.screen}
        data-ended={state.ended}
        data-hydrated={hydrated}
        data-selected={state.selected}
      >
        {screens.map(({ name, src, fallbackSrc, poster }) => (
          <video
            key={name}
            ref={(node) => {
              if (node) videos.current[name] = node;
            }}
            className={`console-video ${state.screen === name ? "is-active" : ""}`}
            src={fallbackSrc ? undefined : src}
            poster={poster}
            preload="auto"
            muted
            playsInline
            disablePictureInPicture
            aria-hidden="true"
            tabIndex={-1}
            onLoadedData={() => setLoaded((current) => ({ ...current, [name]: true }))}
            onError={() => setFailed(name)}
            onEnded={() => {
              if (session.current.screen === name) {
                dispatch({ type: "end", screen: name, restart: session.current.restart });
              }
            }}
          >
            {fallbackSrc ? (
              <>
                <source src={src} type="video/mp4" />
                <source src={fallbackSrc} type="video/quicktime" onError={() => setFailed(name)} />
              </>
            ) : null}
          </video>
        ))}
        {state.screen === "boot" && state.ended && (
          <img className="console-still" src="/assets/aistudio/splash_screen_still.png" alt="" />
        )}
        {state.screen === "intro" && state.ended && (
          <img className="console-still" src={introStill.url} alt="" />
        )}
        {menuReady && <img className="console-still" src={menuStill.url} alt="" />}
        {state.screen === "soup" && state.ended && (
          <img className="console-still" src="/assets/aistudio/soup_screen_still.png" alt="" />
        )}
        <img
          className="preload-still"
          src="/assets/aistudio/splash_screen_still.png"
          alt=""
          aria-hidden="true"
        />
        <img className="preload-still" src={introStill.url} alt="" aria-hidden="true" />
        <img className="preload-still" src={menuStill.url} alt="" aria-hidden="true" />
        <img
          className="preload-still"
          src="/assets/aistudio/soup_screen_still.png"
          alt=""
          aria-hidden="true"
        />

        {sections.map((section, index) => (
          <button
            key={section}
            type="button"
            className={`hit-zone menu-zone ${menuReady && state.selected === index ? "is-selected" : ""}`}
            style={rectangle(
              index % 2 === 0 ? 230 : 369,
              rows[Math.floor(index / 2)] ?? 164,
              index % 2 === 0 ? 133 : 131,
              index < 2 ? 68 : 63,
            )}
            aria-label={section}
            aria-pressed={menuReady && state.selected === index}
            disabled={!menuReady}
            onClick={() => act({ type: "select", index })}
          />
        ))}
        {directions.map(({ direction, label, box }) => (
          <button
            key={direction}
            type="button"
            className="hit-zone direction-zone"
            style={box}
            aria-label={label}
            disabled={!menuReady}
            onClick={() => act({ type: "move", direction })}
          />
        ))}
        <button
          type="button"
          className={`hit-zone action-zone ${(state.screen === "boot" || state.screen === "intro") && state.ended ? "awaiting-confirm" : ""}`}
          style={rectangle(291, 791, 123, 123)}
          aria-label="A — подтвердить"
          onClick={() => act({ type: "confirm" })}
        />
        <button
          type="button"
          className="hit-zone action-zone"
          style={rectangle(400, 693, 126, 126)}
          aria-label={state.screen === "soup" ? "B — назад в меню" : "B — начать заново"}
          onClick={() => act({ type: "reset" })}
        />

        {(showFailedNotice || showBlockedNotice) && (
          <div className="playback-notice" role="alert">
            <span>
              {showFailedNotice ? "Не удалось загрузить видео" : "Нажмите, чтобы продолжить"}
            </span>
            <button type="button" onClick={retry}>
              {showFailedNotice ? "Повторить" : "Продолжить"}
            </button>
          </div>
        )}
        {!loaded[state.screen] && !showFailedNotice && !showBlockedNotice && (
          <div className="loading-indicator" role="status" aria-label="Загрузка анимации">
            <span />
          </div>
        )}
        <div className="sr-only" aria-live="polite">
          {state.screen === "boot"
            ? state.ended
              ? "Нажмите A или Enter, чтобы начать"
              : "Запуск консоли. B — начать заново"
            : state.screen === "intro"
              ? state.ended
                ? "Нажмите A или Enter, чтобы войти"
                : "Заставка. A — войти, B — начать заново"
              : state.screen === "entry"
                ? "Вход"
                : state.screen === "soup"
                  ? state.ended
                    ? "Раздел Suplar: Borş 6 манат, Düşbərə 6 манат. B — назад в меню"
                    : "Раздел Suplar"
                  : menuReady
                    ? `Выбран раздел: ${sections[state.selected] ?? sections[0]}`
                    : "Анимация меню"}
        </div>
      </div>
    </main>
  );
}
