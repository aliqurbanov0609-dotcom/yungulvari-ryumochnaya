import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Route } from "@/routes/index";
import { resetSessionMusic } from "@/lib/console-audio";

const IndexComponent = Route.options.component!;

describe("Console index interactions", () => {
  beforeEach(() => {
    resetSessionMusic();
    vi.restoreAllMocks();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        arrayBuffer: async () => new ArrayBuffer(8),
      })),
    );
  });

  afterEach(() => {
    resetSessionMusic();
    vi.unstubAllGlobals();
  });

  it("runs screen1 -> screen2 -> screen3 -> screen3.1 -> interactive menu and navigates D-pad + Kanape + Soyuqlar + B", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
    const pauseSpy = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});

    const { container } = render(<IndexComponent />);
    const consoleEl = screen.getByTestId("console");
    const videos = Array.from(container.querySelectorAll("video"));
    const [
      screen1Video,
      screen2Video,
      screen3Video,
      screen3_1Video,
      soupVideo,
      soyuqlarVideo,
      kanapeVideo,
    ] = videos;

    // 1. Opens on screen1 without loop
    expect(consoleEl).toHaveAttribute("data-screen", "screen1");
    expect(screen1Video).toHaveAttribute("src", "/assets/aistudio/screen1_d9ba2e58.mp4");
    expect(screen1Video).not.toHaveAttribute("loop");

    // 2. Pressing A on screen1 immediately starts screen2 (screen2.2_4b8a9838.mp4)
    fireEvent.click(screen.getByRole("button", { name: "A — подтвердить" }));
    await waitFor(() => {
      expect(consoleEl).toHaveAttribute("data-screen", "screen2");
    });
    expect(screen2Video).toHaveAttribute("src", "/assets/aistudio/screen2.2_4b8a9838.mp4");

    // 3. screen2 ends -> screen3 (screen3.mp4)
    fireEvent.ended(screen2Video!);
    await waitFor(() => {
      expect(consoleEl).toHaveAttribute("data-screen", "screen3");
    });
    expect(screen3Video).toHaveAttribute("src", "/assets/aistudio/screen3_b40ba120.mp4");

    // 4. screen3 ends -> screen3_1 (screen3.1.mp4), D-pad still locked until screen3.1 ends
    fireEvent.ended(screen3Video!);
    await waitFor(() => {
      expect(consoleEl).toHaveAttribute("data-screen", "screen3_1");
      expect(consoleEl).toHaveAttribute("data-ended", "false");
    });
    expect(screen3_1Video).toHaveAttribute("src", "/assets/aistudio/screen3.1_b74e5ef5.mp4");
    expect(screen.getByRole("button", { name: "Вправо" })).toBeDisabled();

    // 5. screen3_1 ends -> interactive menu with Suplar (0) selected and yellow active frame visible
    fireEvent.ended(screen3_1Video!);
    await waitFor(() => {
      expect(consoleEl).toHaveAttribute("data-ended", "true");
      expect(consoleEl).toHaveAttribute("data-selected", "0");
    });
    expect(screen.getByTestId("menu-active-frame")).toBeInTheDocument();

    // 6. D-pad / arrows navigate grid accurately: Down -> Kanape (2)
    fireEvent.keyDown(window, { key: "ArrowDown", code: "ArrowDown" });
    expect(consoleEl).toHaveAttribute("data-selected", "2");

    // 7. A opens Kanape (kanape.mp4)
    fireEvent.keyDown(window, { key: "ф", code: "KeyA" });
    await waitFor(() => {
      expect(consoleEl).toHaveAttribute("data-screen", "kanape");
      expect(consoleEl).toHaveAttribute("data-ended", "false");
    });
    expect(kanapeVideo).toHaveAttribute("src", "/assets/aistudio/kanape_17c9e284.mp4");
    expect(kanapeVideo).not.toHaveAttribute("loop");

    fireEvent.ended(kanapeVideo!);
    await waitFor(() => {
      expect(consoleEl).toHaveAttribute("data-ended", "true");
    });

    // 8. B returns to screen3_1 preserving selection (2 = Kanape) without replaying intro videos
    pauseSpy.mockClear();
    fireEvent.keyDown(window, { key: "и", code: "KeyB" });
    await waitFor(() => {
      expect(consoleEl).toHaveAttribute("data-screen", "screen3_1");
      expect(consoleEl).toHaveAttribute("data-ended", "true");
      expect(consoleEl).toHaveAttribute("data-selected", "2");
    });

    // 9. Navigate Up -> Suplar (0), Right -> Soyuqlar (1), A -> Soyuqlar (soyuqlar.mp4)
    fireEvent.click(screen.getByRole("button", { name: "Вверх" }));
    fireEvent.click(screen.getByRole("button", { name: "Вправо" }));
    expect(consoleEl).toHaveAttribute("data-selected", "1");

    fireEvent.click(screen.getByRole("button", { name: "A — подтвердить" }));
    await waitFor(() => {
      expect(consoleEl).toHaveAttribute("data-screen", "soyuqlar");
    });
    expect(soyuqlarVideo).toHaveAttribute("src", "/assets/aistudio/soyuqlar_e829986c.mp4");

    fireEvent.ended(soyuqlarVideo!);
    await waitFor(() => {
      expect(consoleEl).toHaveAttribute("data-ended", "true");
    });

    // 10. Soyuqlar dishes: neon frame & PLAY arrow start at dish 0 (Yüngülvari yaşıl zeytun)
    const activeDishFrame = screen.getByTestId("dish-active-frame");
    const playArrow = screen.getByTestId("dish-play-arrow");
    expect(activeDishFrame).toBeInTheDocument();
    expect(playArrow).toBeInTheDocument();
    const initialArrowTop = playArrow.style.top;

    // Clicking olive plate image activates dish 0
    fireEvent.click(screen.getByTestId("dish-image-yungulvari-yasil-zeytun"));
    expect(consoleEl).toHaveAttribute("data-dish-selected", "0");
    expect(consoleEl).toHaveAttribute("data-dish-activated", "0");

    // Moving DOWN via D-pad moves selection + PLAY arrow to dish 1 (Turşu assortisi), then A activates it
    fireEvent.click(screen.getByRole("button", { name: "Вниз" }));
    expect(consoleEl).toHaveAttribute("data-dish-selected", "1");
    expect(consoleEl).toHaveAttribute("data-dish-activated", "");
    expect(playArrow.style.top).not.toBe(initialArrowTop);

    fireEvent.keyDown(window, { key: "ф", code: "KeyA" });
    expect(consoleEl).toHaveAttribute("data-dish-activated", "1");

    // Clicking another dish card (Paştet) and dish image (Siyənək) activates them directly
    fireEvent.click(screen.getByTestId("dish-card-pastet"));
    expect(consoleEl).toHaveAttribute("data-dish-selected", "3");
    expect(consoleEl).toHaveAttribute("data-dish-activated", "3");

    fireEvent.click(screen.getByTestId("dish-image-siyenek-kartof"));
    expect(consoleEl).toHaveAttribute("data-dish-selected", "6");
    expect(consoleEl).toHaveAttribute("data-dish-activated", "6");

    // Moving UP via ArrowUp & clicking PLAY arrow activates dish 5 (Skumbriya)
    fireEvent.keyDown(window, { key: "ArrowUp", code: "ArrowUp" });
    expect(consoleEl).toHaveAttribute("data-dish-selected", "5");
    fireEvent.click(screen.getByTestId("dish-play-arrow"));
    expect(consoleEl).toHaveAttribute("data-dish-activated", "5");

    // B returns to screen3_1 preserving Soyuqlar (1)
    fireEvent.click(screen.getByRole("button", { name: "B — назад в меню" }));
    await waitFor(() => {
      expect(consoleEl).toHaveAttribute("data-screen", "screen3_1");
      expect(consoleEl).toHaveAttribute("data-ended", "true");
      expect(consoleEl).toHaveAttribute("data-selected", "1");
    });

    // 11. Universal category dish interactivity also works on Suplar (Borş / Düşbərə)
    fireEvent.click(screen.getByRole("button", { name: "Влево" }));
    fireEvent.click(screen.getByRole("button", { name: "A — подтвердить" }));
    await waitFor(() => {
      expect(consoleEl).toHaveAttribute("data-screen", "soup");
    });
    fireEvent.ended(soupVideo!);
    await waitFor(() => {
      expect(consoleEl).toHaveAttribute("data-ended", "true");
    });
    fireEvent.click(screen.getByTestId("dish-image-dusbere"));
    expect(consoleEl).toHaveAttribute("data-dish-selected", "1");
    expect(consoleEl).toHaveAttribute("data-dish-activated", "1");
  });

  it("allows A to skip screen1, screen2, and screen3 one stage at a time without double-skipping or showing continue banner on screen1", async () => {
    const playMock = vi
      .spyOn(HTMLMediaElement.prototype, "play")
      .mockRejectedValue(new DOMException("Blocked", "NotAllowedError"));
    vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});

    render(<IndexComponent />);
    const consoleEl = screen.getByTestId("console");

    await waitFor(() => {
      expect(playMock).toHaveBeenCalled();
    });

    // First screen never shows "Нажмите, чтобы продолжить"
    expect(screen.queryByText("Нажмите, чтобы продолжить")).not.toBeInTheDocument();

    // Pressing A once on screen1 advances ONLY to screen2
    playMock.mockResolvedValueOnce(undefined);
    fireEvent.keyDown(window, { key: "ф", code: "KeyA" });
    await waitFor(() => {
      expect(consoleEl).toHaveAttribute("data-screen", "screen2");
    });

    // Pressing A on screen2 advances ONLY to screen3
    playMock.mockResolvedValueOnce(undefined);
    fireEvent.click(screen.getByRole("button", { name: "A — подтвердить" }));
    await waitFor(() => {
      expect(consoleEl).toHaveAttribute("data-screen", "screen3");
    });

    // Pressing A on screen3 advances ONLY to screen3_1 (playing, not menuReady)
    playMock.mockResolvedValueOnce(undefined);
    fireEvent.keyDown(window, { key: "ф", code: "KeyA" });
    await waitFor(() => {
      expect(consoleEl).toHaveAttribute("data-screen", "screen3_1");
      expect(consoleEl).toHaveAttribute("data-ended", "false");
    });
  });
});
