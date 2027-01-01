import { describe, expect, it } from "vitest";
import { consoleReducer, initialState, type ConsoleState } from "@/lib/console-state";

const screen2Playing: ConsoleState = { ...initialState, screen: "screen2", ended: false };
const screen3Playing: ConsoleState = { ...initialState, screen: "screen3", ended: false };
const screen3_1Playing: ConsoleState = { ...initialState, screen: "screen3_1", ended: false };
const menuReady: ConsoleState = { ...initialState, screen: "screen3_1", ended: true };

describe("Console rules", () => {
  it("starts on screen1, advances to screen2 on end or immediate A", () => {
    expect(initialState).toEqual({
      screen: "screen1",
      ended: false,
      selected: 0,
      dishSelected: 0,
      dishActivated: null,
      dishActivationCount: 0,
      restart: 0,
    });
    expect(consoleReducer(initialState, { type: "end", screen: "screen1", restart: 0 })).toEqual(
      screen2Playing,
    );
    expect(consoleReducer(initialState, { type: "confirm" })).toEqual(screen2Playing);
  });

  it("screen2 advances to screen3, and screen3 advances to screen3_1 without unlocking menu early", () => {
    expect(consoleReducer(screen2Playing, { type: "end", screen: "screen2", restart: 0 })).toEqual(
      screen3Playing,
    );
    expect(consoleReducer(screen2Playing, { type: "confirm" })).toEqual(screen3Playing);
    expect(consoleReducer(screen3Playing, { type: "end", screen: "screen3", restart: 0 })).toEqual(
      screen3_1Playing,
    );
    expect(consoleReducer(screen3Playing, { type: "confirm" })).toEqual(screen3_1Playing);
  });

  it("screen3_1 plays to end and activates interactive menu with Suplar selected", () => {
    expect(consoleReducer(screen3_1Playing, { type: "confirm" })).toEqual(screen3_1Playing);
    expect(
      consoleReducer(screen3_1Playing, { type: "end", screen: "screen3_1", restart: 0 }),
    ).toEqual(menuReady);
  });

  it("arrows move across 6 rows and 2 columns and clamp at edges", () => {
    expect(consoleReducer(menuReady, { type: "move", direction: "down" }).selected).toBe(2);
    expect(consoleReducer(menuReady, { type: "move", direction: "right" }).selected).toBe(1);
    expect(
      consoleReducer({ ...menuReady, selected: 11 }, { type: "move", direction: "up" }).selected,
    ).toBe(9);
    expect(
      consoleReducer({ ...menuReady, selected: 11 }, { type: "move", direction: "left" }).selected,
    ).toBe(10);
    expect(consoleReducer(menuReady, { type: "move", direction: "up" }).selected).toBe(0);
    expect(
      consoleReducer({ ...menuReady, selected: 11 }, { type: "move", direction: "down" }).selected,
    ).toBe(11);
  });

  it("opens Suplar (0), Soyuqlar (1), and Kanape (2) via select or confirm and freezes on end", () => {
    for (const [index, target] of [
      [0, "soup"],
      [1, "soyuqlar"],
      [2, "kanape"],
    ] as const) {
      const viaSelect = consoleReducer(menuReady, { type: "select", index });
      expect(viaSelect).toEqual({
        ...menuReady,
        screen: target,
        ended: false,
        selected: index,
        dishSelected: 0,
        dishActivated: null,
      });

      const viaConfirm = consoleReducer({ ...menuReady, selected: index }, { type: "confirm" });
      expect(viaConfirm).toEqual({
        ...menuReady,
        screen: target,
        ended: false,
        selected: index,
        dishSelected: 0,
        dishActivated: null,
      });

      const ended = consoleReducer(viaConfirm, { type: "end", screen: target, restart: 0 });
      expect(ended).toEqual({ ...viaConfirm, ended: true });

      // B returns to screen3 ready menu preserving the last selected category
      expect(consoleReducer(ended, { type: "reset" })).toEqual({
        ...menuReady,
        selected: index,
      });
    }
  });

  it("navigates dishes in Soyuqlar with UP/DOWN, activates via confirm or activateDish, and resets on B", () => {
    const soyuqlarReady: ConsoleState = {
      ...menuReady,
      screen: "soyuqlar",
      selected: 1,
      ended: true,
    };

    // UP at top clamps to 0; DOWN moves through 7 dishes (0..6) and clamps at 6
    expect(consoleReducer(soyuqlarReady, { type: "move", direction: "up" })).toEqual(soyuqlarReady);
    const movedDown = consoleReducer(soyuqlarReady, { type: "move", direction: "down" });
    expect(movedDown.dishSelected).toBe(1);
    expect(movedDown.dishActivated).toBeNull();

    // Confirm (A) activates selected dish
    const confirmed = consoleReducer(movedDown, { type: "confirm" });
    expect(confirmed.dishSelected).toBe(1);
    expect(confirmed.dishActivated).toBe(1);
    expect(confirmed.dishActivationCount).toBe(1);

    // Direct dish click (activateDish) selects and activates any dish
    const clicked = consoleReducer(confirmed, { type: "activateDish", index: 5 });
    expect(clicked.dishSelected).toBe(5);
    expect(clicked.dishActivated).toBe(5);
    expect(clicked.dishActivationCount).toBe(2);

    // Clamps at last dish (6)
    const afterFirstDown = consoleReducer(clicked, { type: "move", direction: "down" });
    const atBottom = consoleReducer(afterFirstDown, { type: "move", direction: "down" });
    expect(atBottom.dishSelected).toBe(6);

    // Invalid dish index is ignored
    expect(consoleReducer(atBottom, { type: "activateDish", index: 99 })).toEqual(atBottom);

    // B returns to main menu preserving category index (1) and resetting dish state
    expect(consoleReducer(atBottom, { type: "reset" })).toEqual({
      ...menuReady,
      selected: 1,
      dishSelected: 0,
      dishActivated: null,
      dishActivationCount: 2,
    });
  });

  it("sections 3..11 select without leaving screen3", () => {
    for (let index = 3; index < 12; index++) {
      expect(consoleReducer(menuReady, { type: "select", index })).toEqual({
        ...menuReady,
        selected: index,
      });
      expect(consoleReducer({ ...menuReady, selected: index }, { type: "confirm" })).toEqual({
        ...menuReady,
        selected: index,
      });
    }
  });

  it("B does not select or skip during animation modes screen1, screen2, screen3, screen3_1 playing", () => {
    expect(consoleReducer(initialState, { type: "reset" })).toEqual(initialState);
    expect(consoleReducer(screen2Playing, { type: "reset" })).toEqual(screen2Playing);
    expect(consoleReducer(screen3Playing, { type: "reset" })).toEqual(screen3Playing);
    expect(consoleReducer(screen3_1Playing, { type: "reset" })).toEqual(screen3_1Playing);
  });

  it("B on interactive menu restarts from screen1", () => {
    expect(consoleReducer({ ...menuReady, selected: 5, restart: 2 }, { type: "reset" })).toEqual({
      ...initialState,
      restart: 3,
    });
  });

  it.each(["screen1", "screen2", "screen3", "screen3_1", "soup", "soyuqlar", "kanape"] as const)(
    "selection and arrows are locked while %s is animating",
    (screen) => {
      const state = { ...initialState, screen };
      expect(consoleReducer(state, { type: "select", index: 2 })).toEqual(state);
      expect(consoleReducer(state, { type: "move", direction: "down" })).toEqual(state);
      expect(consoleReducer(state, { type: "activateDish", index: 0 })).toEqual(state);
    },
  );

  it("ignores stale completion events after transition or restart", () => {
    expect(consoleReducer(screen2Playing, { type: "end", screen: "screen1", restart: 0 })).toEqual(
      screen2Playing,
    );
    const restarted = { ...initialState, restart: 2 };
    expect(consoleReducer(restarted, { type: "end", screen: "screen1", restart: 1 })).toEqual(
      restarted,
    );
  });

  it("invalid indices cannot select a nonexistent section", () => {
    for (const index of [-1, 12, 1.5, NaN]) {
      expect(consoleReducer(menuReady, { type: "select", index })).toEqual(menuReady);
    }
  });
});
