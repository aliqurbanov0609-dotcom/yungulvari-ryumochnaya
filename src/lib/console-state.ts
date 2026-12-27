export type Screen = "boot" | "intro" | "entry" | "menu" | "soup";
export type Direction = "up" | "down" | "left" | "right";
export interface ConsoleState {
  screen: Screen;
  ended: boolean;
  selected: number;
  restart: number;
}
export type ConsoleAction =
  | { type: "confirm" }
  | { type: "reset" }
  | { type: "end"; screen: Screen; restart: number }
  | { type: "move"; direction: Direction }
  | { type: "select"; index: number };

export const initialState: ConsoleState = {
  screen: "boot",
  ended: false,
  selected: 0,
  restart: 0,
};
export const sections = [
  "Suplar",
  "Soyuqlar",
  "Kanape",
  "Sosislər (2-li)",
  "Zakuskalar",
  "İstilər",
  "Pivələr",
  "Araqlar",
  "Nastoykalar",
  "Şərablar",
  "Elə belə içkilər",
  "Əlavələr",
] as const;

export function consoleReducer(state: ConsoleState, action: ConsoleAction): ConsoleState {
  switch (action.type) {
    case "confirm":
      if (state.screen === "boot") {
        return state.ended ? { ...state, screen: "intro", ended: false } : state;
      }
      if (state.screen === "intro") {
        return { ...state, screen: "entry", ended: false };
      }
      if (state.screen === "menu" && state.ended && state.selected === 0) {
        return { ...state, screen: "soup", ended: false };
      }
      return state;
    case "reset":
      if (state.screen === "soup") {
        return { ...state, screen: "menu", ended: true, selected: 0 };
      }
      return { ...initialState, restart: state.restart + 1 };
    case "end":
      if (state.screen !== action.screen || state.restart !== action.restart) return state;
      return state.screen === "entry"
        ? { ...state, screen: "menu", ended: false }
        : { ...state, ended: true };
    case "select":
      if (
        state.screen !== "menu" ||
        !state.ended ||
        !Number.isInteger(action.index) ||
        action.index < 0 ||
        action.index >= 12
      ) {
        return state;
      }
      if (action.index === 0) {
        return { ...state, screen: "soup", ended: false, selected: 0 };
      }
      return { ...state, selected: action.index };
    case "move": {
      if (state.screen !== "menu" || !state.ended) return state;
      const row = Math.floor(state.selected / 2);
      const column = state.selected % 2;
      switch (action.direction) {
        case "up":
          return { ...state, selected: Math.max(0, row - 1) * 2 + column };
        case "down":
          return { ...state, selected: Math.min(5, row + 1) * 2 + column };
        case "left":
          return { ...state, selected: row * 2 };
        case "right":
          return { ...state, selected: row * 2 + 1 };
      }
    }
  }
}
