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

  it("plays screen_0.1 to end, freezes, advances to intro on KeyA, and resets on KeyB regardless of layout", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});

    const { container } = render(<IndexComponent />);

    const consoleEl = screen.getByTestId("console");
    expect(consoleEl).toHaveAttribute("data-screen", "boot");
    expect(consoleEl).toHaveAttribute("data-ended", "false");

    // Pressing A while screen_0.1 is still playing should not skip it
    fireEvent.keyDown(window, { key: "ф", code: "KeyA" });
    expect(consoleEl).toHaveAttribute("data-screen", "boot");

    // Finish boot video -> still frame appears and A confirms into intro
    const bootVideo = container.querySelector("video");
    expect(bootVideo).not.toBeNull();
    fireEvent.ended(bootVideo!);

    await waitFor(() => {
      expect(consoleEl).toHaveAttribute("data-ended", "true");
    });
    expect(
      container.querySelector('img.console-still[src="/assets/aistudio/splash_screen_still.png"]'),
    ).toBeInTheDocument();

    // Russian layout produces key: "ф" with code: "KeyA"
    fireEvent.keyDown(window, { key: "ф", code: "KeyA" });
    await waitFor(() => {
      expect(consoleEl).toHaveAttribute("data-screen", "intro");
    });

    // Russian layout produces key: "и" with code: "KeyB"
    fireEvent.keyDown(window, { key: "и", code: "KeyB" });
    await waitFor(() => {
      expect(consoleEl).toHaveAttribute("data-screen", "boot");
    });
  });

  it("never shows 'Нажмите, чтобы продолжить' banner on the first screen even if autoplay rejects", async () => {
    const playMock = vi
      .spyOn(HTMLMediaElement.prototype, "play")
      .mockRejectedValue(new DOMException("Blocked", "NotAllowedError"));
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});

    const { container } = render(<IndexComponent />);

    await waitFor(() => {
      expect(playMock).toHaveBeenCalled();
    });

    expect(screen.queryByText("Нажмите, чтобы продолжить")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Продолжить" })).not.toBeInTheDocument();

    // Finish boot, press A -> intro, press A -> entry (blocked) -> shows Продолжить
    const bootVideo = container.querySelector("video");
    fireEvent.ended(bootVideo!);
    playMock.mockResolvedValueOnce(undefined);
    fireEvent.click(screen.getByRole("button", { name: "A — подтвердить" }));

    const consoleEl = screen.getByTestId("console");
    await waitFor(() => {
      expect(consoleEl).toHaveAttribute("data-screen", "intro");
    });

    playMock.mockRejectedValueOnce(new DOMException("Blocked", "NotAllowedError"));
    fireEvent.keyDown(window, { key: "a", code: "KeyA" });

    await waitFor(() => {
      expect(consoleEl).toHaveAttribute("data-screen", "entry");
      expect(screen.getByRole("button", { name: "Продолжить" })).toBeInTheDocument();
    });

    playMock.mockResolvedValueOnce(undefined);
    fireEvent.click(screen.getByRole("button", { name: "Продолжить" }));

    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Продолжить" })).not.toBeInTheDocument();
    });
  });

  it("opens soup_screen when Suplar is clicked and returns to menu on B", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});

    const { container } = render(<IndexComponent />);
    const consoleEl = screen.getByTestId("console");
    const videos = container.querySelectorAll("video");
    const [bootVideo, , entryVideo, menuVideo, soupVideo] = Array.from(videos);

    fireEvent.ended(bootVideo!);
    fireEvent.click(screen.getByRole("button", { name: "A — подтвердить" }));
    fireEvent.click(screen.getByRole("button", { name: "A — подтвердить" }));
    fireEvent.ended(entryVideo!);
    fireEvent.ended(menuVideo!);

    await waitFor(() => {
      expect(consoleEl).toHaveAttribute("data-screen", "menu");
      expect(consoleEl).toHaveAttribute("data-ended", "true");
    });

    fireEvent.click(screen.getByRole("button", { name: "Suplar" }));
    await waitFor(() => {
      expect(consoleEl).toHaveAttribute("data-screen", "soup");
      expect(consoleEl).toHaveAttribute("data-ended", "false");
    });

    fireEvent.ended(soupVideo!);
    await waitFor(() => {
      expect(consoleEl).toHaveAttribute("data-ended", "true");
    });
    expect(
      container.querySelector('img.console-still[src="/assets/aistudio/soup_screen_still.png"]'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "B — назад в меню" }));
    await waitFor(() => {
      expect(consoleEl).toHaveAttribute("data-screen", "menu");
      expect(consoleEl).toHaveAttribute("data-ended", "true");
    });
  });
});
