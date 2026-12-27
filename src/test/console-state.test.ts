import { describe, expect, it } from "vitest";
import { consoleReducer, initialState, type ConsoleState } from "@/lib/console-state";

const bootEnded: ConsoleState = { ...initialState, screen: "boot", ended: true };
const introState: ConsoleState = { ...initialState, screen: "intro", ended: false };
const ready: ConsoleState = { ...initialState, screen: "menu", ended: true };
const soupPlaying: ConsoleState = { ...initialState, screen: "soup", ended: false };

describe("Console rules", () => {
  it("boot animation plays to the end, freezes, and requires A to proceed to intro", () => {
    expect(consoleReducer(initialState, { type: "confirm" })).toEqual(initialState);

    const frozen = consoleReducer(initialState, { type: "end", screen: "boot", restart: 0 });
    expect(frozen).toEqual(bootEnded);

    expect(consoleReducer(frozen, { type: "confirm" })).toEqual(introState);
  });

  it("A immediately enters even during the intro", () => {
    expect(consoleReducer(introState, { type: "confirm" })).toMatchObject({
      screen: "entry",
      ended: false,
    });
  });

  it("intro freezes when it ends", () => {
    expect(consoleReducer(introState, { type: "end", screen: "intro", restart: 0 })).toMatchObject({
      screen: "intro",
      ended: true,
    });
  });

  it("entry ends directly into a playing menu", () => {
    expect(
      consoleReducer(
        { ...initialState, screen: "entry" },
        { type: "end", screen: "entry", restart: 0 },
      ),
    ).toMatchObject({ screen: "menu", ended: false });
  });

  it("menu ends on its final frame with Suplar selected", () => {
    expect(
      consoleReducer(
        { ...initialState, screen: "menu" },
        { type: "end", screen: "menu", restart: 0 },
      ),
    ).toEqual(ready);
  });

  it("selecting Suplar or confirming when Suplar is selected opens soup animation, and B returns to menu", () => {
    expect(consoleReducer(ready, { type: "select", index: 0 })).toEqual(soupPlaying);
    expect(consoleReducer(ready, { type: "confirm" })).toEqual(soupPlaying);

    const soupEnded = consoleReducer(soupPlaying, { type: "end", screen: "soup", restart: 0 });
    expect(soupEnded).toEqual({ ...soupPlaying, ended: true });

    expect(consoleReducer(soupEnded, { type: "reset" })).toEqual(ready);
    expect(consoleReducer(soupPlaying, { type: "reset" })).toEqual(ready);
  });

  it.each(["boot", "intro", "entry", "menu"] as const)(
    "B restarts and resets selection from %s",
    (screen) => {
      expect(
        consoleReducer({ ...ready, screen, selected: 11, restart: 3 }, { type: "reset" }),
      ).toEqual({ ...initialState, restart: 4 });
    },
  );

  it.each(["boot", "intro", "entry", "menu", "soup"] as const)(
    "selection and arrows are locked during %s animation",
    (screen) => {
      const state = { ...initialState, screen };
      expect(consoleReducer(state, { type: "select", index: 5 })).toEqual(state);
      expect(consoleReducer(state, { type: "move", direction: "down" })).toEqual(state);
    },
  );

  it("arrows use six rows and two columns, clamping at edges", () => {
    expect(consoleReducer(ready, { type: "move", direction: "down" }).selected).toBe(2);
    expect(consoleReducer(ready, { type: "move", direction: "right" }).selected).toBe(1);
    expect(
      consoleReducer({ ...ready, selected: 11 }, { type: "move", direction: "up" }).selected,
    ).toBe(9);
    expect(
      consoleReducer({ ...ready, selected: 11 }, { type: "move", direction: "left" }).selected,
    ).toBe(10);
    expect(consoleReducer(ready, { type: "move", direction: "up" }).selected).toBe(0);
    expect(
      consoleReducer({ ...ready, selected: 11 }, { type: "move", direction: "down" }).selected,
    ).toBe(11);
  });

  it("sections 1..11 can be selected without opening content", () => {
    for (let index = 1; index < 12; index++) {
      expect(consoleReducer(ready, { type: "select", index })).toEqual({
        ...ready,
        selected: index,
      });
    }
  });

  it("A confirms without leaving the menu on sections without content or interrupting entry", () => {
    expect(consoleReducer({ ...ready, selected: 3 }, { type: "confirm" })).toEqual({
      ...ready,
      selected: 3,
    });
    const entry = { ...initialState, screen: "entry" as const };
    expect(consoleReducer(entry, { type: "confirm" })).toEqual(entry);
  });

  it("ignores stale completion events after restart", () => {
    const state = { ...initialState, restart: 2 };
    expect(consoleReducer(state, { type: "end", screen: "boot", restart: 1 })).toEqual(state);
    expect(consoleReducer(state, { type: "end", screen: "intro", restart: 2 })).toEqual(state);
  });

  it("invalid indices cannot select a nonexistent section", () => {
    for (const index of [-1, 12, 1.5, NaN])
      expect(consoleReducer(ready, { type: "select", index })).toEqual(ready);
  });
});
