import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useReducer, useRef, useState, type CSSProperties } from "react";
import { getSessionMusic, resetSessionMusic } from "@/lib/console-audio";
import { getCategoryDishes, type Box540 } from "@/lib/console-dishes";
import {
  consoleReducer,
  initialState,
  isCategoryScreen,
  sections,
  type ConsoleAction,
  type Direction,
  type Screen,
} from "@/lib/console-state";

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
  preloadNext?: Screen;
}> = [
  {
    name: "screen1",
    src: "/assets/aistudio/screen1_d9ba2e58.mp4",
    poster: "/assets/aistudio/screen1_poster.png",
    preloadNext: "screen2",
  },
  {
    name: "screen2",
    src: "/assets/aistudio/screen2.2_4b8a9838.mp4",
    poster: "/assets/aistudio/screen2_2_poster.png",
    preloadNext: "screen3",
  },
  {
    name: "screen3",
    src: "/assets/aistudio/screen3_b40ba120.mp4",
    poster: "/assets/aistudio/screen3_poster.png",
    preloadNext: "screen3_1",
  },
  {
    name: "screen3_1",
    src: "/assets/aistudio/screen3.1_b74e5ef5.mp4",
    poster: "/assets/aistudio/screen3_1_poster.png",
  },
  {
    name: "soup",
    src: "/assets/aistudio/soup_screen.mp4",
    fallbackSrc: "/assets/aistudio/soup_screen_51be8954.MOV",
    poster: "/assets/aistudio/soup_screen_poster.png",
  },
  {
    name: "soyuqlar",
    src: "/assets/aistudio/soyuqlar_e829986c.mp4",
    poster: "/assets/aistudio/soyuqlar_poster.png",
  },
  {
    name: "kanape",
    src: "/assets/aistudio/kanape_17c9e284.mp4",
    poster: "/assets/aistudio/kanape_poster.png",
  },
];

const screenMap = new Map(screens.map((item) => [item.name, item]));

const cardRows = [172, 244, 316, 388, 460, 531];
const cardHeights = [60, 59, 58, 58, 57, 57];

function rectangle(x: number, y: number, width: number, height: number): CSSProperties {
  return {
    left: `${x / 5.4}%`,
    top: `${y / 9.6}%`,
    width: `${width / 5.4}%`,
    height: `${height / 9.6}%`,
  };
}

function boxStyle(box: Box540): CSSProperties {
  return rectangle(box.x, box.y, box.width, box.height);
}

function cardRectangle(index: number): CSSProperties {
  const row = Math.floor(index / 2);
  const col = index % 2;
  return rectangle(col === 0 ? 239 : 365, cardRows[row] ?? 172, 121, cardHeights[row] ?? 58);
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
  const [underlay, setUnderlay] = useState<Screen | null>(null);
  const videos = useRef<Partial<Record<Screen, HTMLVideoElement>>>({});
  const prevScreen = useRef<Screen>(state.screen);
  const session = useRef(state);
  session.current = state;

  const menuReady = state.screen === "screen3_1" && state.ended;
  const categoryDishesList = isCategoryScreen(state.screen) ? getCategoryDishes(state.screen) : [];
  const dishReady = isCategoryScreen(state.screen) && state.ended && categoryDishesList.length > 0;
  const activeDish = dishReady ? categoryDishesList[state.dishSelected] : undefined;
  const controlsReady = menuReady || dishReady;
  const showFailedNotice = failed === state.screen;
  const showBlockedNotice = blocked && state.screen !== "screen1";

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
    const previous = prevScreen.current;
    prevScreen.current = screen;

    if (previous !== screen && !state.ended) {
      setUnderlay(previous);
    } else {
      setUnderlay(null);
    }

    for (const [name, video] of Object.entries(videos.current)) {
      if (!video || name === screen) continue;
      video.pause();
      video.muted = true;
    }

    const nextToPreload = screenMap.get(screen)?.preloadNext;
    if (nextToPreload) {
      const nextVideo = videos.current[nextToPreload];
      if (nextVideo && nextVideo.readyState === 0) {
        nextVideo.load();
      }
    }

    const active = videos.current[screen];
    if (!active) return;

    if (state.ended) {
      active.pause();
      if (Number.isFinite(active.duration) && active.duration > 0) {
        active.currentTime = active.duration;
      }
      setUnderlay(null);
      return;
    }

    active.currentTime = 0;
    active.muted = true;
    void active.play().catch((error: unknown) => {
      if (session.current.screen !== screen || session.current.restart !== restart) return;
      if (error instanceof DOMException && error.name === "AbortError") return;
      setUnderlay(null);
      setBlocked(true);
    });
  }, [state.screen, state.restart, state.ended]);

  const act = (action: ConsoleAction, detail = 1) => {
    getSessionMusic().unlock();
    if (
      action.type === "confirm" &&
      detail > 1 &&
      (session.current.screen === "screen1" ||
        session.current.screen === "screen2" ||
        session.current.screen === "screen3")
    ) {
      return;
    }
    if (blocked || (state.screen !== "screen1" && videos.current[state.screen]?.paused)) {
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
      if (session.current.screen !== "screen1") {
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
        {...(hydrated
          ? {
              "data-screen": state.screen,
              "data-ended": state.ended,
              "data-hydrated": "true",
              "data-selected": state.selected,
              "data-dish-selected": state.dishSelected,
              "data-dish-activated": state.dishActivated ?? "",
            }
          : { "data-hydrated": "false" })}
      >
        {screens.map(({ name, src, fallbackSrc, poster }) => (
          <video
            key={name}
            ref={(node) => {
              if (node) videos.current[name] = node;
            }}
            className={`console-video ${
              state.screen === name ? "is-active" : underlay === name ? "is-underlay" : ""
            }`}
            src={fallbackSrc ? undefined : src}
            poster={poster}
            preload="auto"
            loop={false}
            muted
            playsInline
            disablePictureInPicture
            aria-hidden="true"
            tabIndex={-1}
            onLoadedData={() => setLoaded((current) => ({ ...current, [name]: true }))}
            onPlaying={() => {
              if (session.current.screen === name) {
                setUnderlay(null);
              }
            }}
            onError={() => setFailed(name)}
            onEnded={(event) => {
              event.currentTarget.pause();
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

        {menuReady && (
          <div
            className="menu-active-frame"
            style={cardRectangle(state.selected)}
            data-testid="menu-active-frame"
            aria-hidden="true"
          />
        )}

        {dishReady && activeDish && (
          <div
            className={`dish-active-frame ${
              state.dishActivated === state.dishSelected ? "is-activated" : ""
            }`}
            style={boxStyle(activeDish.cardBox)}
            data-testid="dish-active-frame"
            aria-hidden="true"
          >
            {state.dishActivated === state.dishSelected && state.dishActivationCount > 0 && (
              <div
                key={`${state.screen}-${state.dishActivationCount}`}
                className="dish-activation-flash"
              />
            )}
          </div>
        )}

        {sections.map((section, index) => (
          <button
            key={section}
            type="button"
            className={`hit-zone menu-zone ${menuReady && state.selected === index ? "is-selected" : ""}`}
            style={cardRectangle(index)}
            aria-label={section}
            aria-pressed={menuReady && state.selected === index}
            disabled={!menuReady}
            onClick={() => act({ type: "select", index })}
          />
        ))}

        {dishReady &&
          categoryDishesList.map((dish, index) => {
            const isSelected = state.dishSelected === index;
            const isActivated = state.dishActivated === index;
            return (
              <button
                key={`${state.screen}-card-${dish.id}`}
                type="button"
                className={`hit-zone dish-card-zone ${isSelected ? "is-selected" : ""} ${
                  isActivated ? "is-activated" : ""
                }`}
                style={boxStyle(dish.cardBox)}
                aria-label={`${dish.name} — ${dish.price}`}
                aria-pressed={isSelected}
                data-testid={`dish-card-${dish.id}`}
                data-activated={isActivated}
                onClick={() => act({ type: "activateDish", index })}
              />
            );
          })}

        {dishReady &&
          categoryDishesList.map((dish, index) => {
            const isSelected = state.dishSelected === index;
            const isActivated = state.dishActivated === index;
            return (
              <button
                key={`${state.screen}-image-${dish.id}`}
                type="button"
                className={`hit-zone dish-image-zone ${isSelected ? "is-selected" : ""} ${
                  isActivated ? "is-activated" : ""
                }`}
                style={boxStyle(dish.imageBox)}
                aria-label={dish.imageLabel}
                aria-pressed={isActivated}
                data-testid={`dish-image-${dish.id}`}
                data-activated={isActivated}
                onClick={() => act({ type: "activateDish", index })}
              />
            );
          })}

        {dishReady && activeDish?.arrowBox && (
          <button
            type="button"
            className={`hit-zone dish-arrow-zone ${
              state.dishActivated === state.dishSelected ? "is-activated" : ""
            }`}
            style={boxStyle(activeDish.arrowBox)}
            aria-label={`PLAY — ${activeDish.name}`}
            aria-pressed={state.dishActivated === state.dishSelected}
            data-testid="dish-play-arrow"
            onClick={() => act({ type: "activateDish", index: state.dishSelected })}
          >
            <svg className="dish-play-arrow" viewBox="0 0 24 30" aria-hidden="true">
              <polygon
                points="3,2 22,15 3,28"
                fill="#ffe44d"
                stroke="#2a1600"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}

        {directions.map(({ direction, label, box }) => (
          <button
            key={direction}
            type="button"
            className="hit-zone direction-zone"
            style={box}
            aria-label={label}
            disabled={!controlsReady}
            onClick={() => act({ type: "move", direction })}
          />
        ))}
        <button
          type="button"
          className={`hit-zone action-zone ${state.screen === "screen1" ? "awaiting-confirm" : ""}`}
          style={rectangle(291, 791, 123, 123)}
          aria-label="A — подтвердить"
          onClick={(event) => act({ type: "confirm" }, event.detail)}
        />
        <button
          type="button"
          className="hit-zone action-zone"
          style={rectangle(400, 693, 126, 126)}
          aria-label={isCategoryScreen(state.screen) ? "B — назад в меню" : "B — начать заново"}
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
          {state.screen === "screen1"
            ? "Заставка. Нажмите A или Enter, чтобы продолжить"
            : state.screen === "screen2"
              ? "Вход в меню. A — пропустить"
              : state.screen === "screen3"
                ? "Переход в меню. A — пропустить"
                : dishReady && activeDish
                  ? state.dishActivated === state.dishSelected
                    ? `Активировано блюдо: ${activeDish.name} — ${activeDish.price}. B — назад в меню`
                    : `Выбрано блюдо: ${activeDish.name} — ${activeDish.price}. A — выбрать, B — назад в меню`
                  : state.screen === "soup"
                    ? "Раздел Suplar"
                    : state.screen === "soyuqlar"
                      ? "Раздел Soyuqlar"
                      : state.screen === "kanape"
                        ? state.ended
                          ? "Раздел Kanape. B — назад в меню"
                          : "Раздел Kanape"
                        : menuReady
                          ? `Выбран раздел: ${sections[state.selected] ?? sections[0]}`
                          : "Анимация меню"}
        </div>
      </div>
    </main>
  );
}
