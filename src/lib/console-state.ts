import { getCategoryDishes, type DishCategoryScreen } from "@/lib/console-dishes";

export type Screen =
  "screen1" | "screen2" | "screen3" | "screen3_1" | "soup" | "soyuqlar" | "kanape";
export type CategoryScreen = DishCategoryScreen;
export type Direction = "up" | "down" | "left" | "right";

export interface ConsoleState {
  screen: Screen;
  ended: boolean;
  selected: number;
  dishSelected: number;
  dishActivated: number | null;
  dishActivationCount: number;
  restart: number;
}

export type ConsoleAction =
  | { type: "confirm" }
  | { type: "reset" }
  | { type: "end"; screen: Screen; restart: number }
  | { type: "move"; direction: Direction }
  | { type: "select"; index: number }
  | { type: "activateDish"; index: number };

export const initialState: ConsoleState = {
  screen: "screen1",
  ended: false,
  selected: 0,
  dishSelected: 0,
  dishActivated: null,
  dishActivationCount: 0,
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

export const categoryScreens: Partial<Record<number, CategoryScreen>> = {
  0: "soup",
  1: "soyuqlar",
  2: "kanape",
};

export function isCategoryScreen(screen: Screen): screen is CategoryScreen {
  return screen === "soup" || screen === "soyuqlar" || screen === "kanape";
}

export function consoleReducer(state: ConsoleState, action: ConsoleAction): ConsoleState {
  switch (action.type) {
    case "confirm": {
      if (state.screen === "screen1") {
        return { ...state, screen: "screen2", ended: false };
      }
      if (state.screen === "screen2") {
        return { ...state, screen: "screen3", ended: false };
      }
      if (state.screen === "screen3") {
        return { ...state, screen: "screen3_1", ended: false };
      }
      if (state.screen === "screen3_1" && state.ended) {
        const target = categoryScreens[state.selected];
        return target
          ? { ...state, screen: target, ended: false, dishSelected: 0, dishActivated: null }
          : state;
      }
      if (isCategoryScreen(state.screen) && state.ended) {
        const dishes = getCategoryDishes(state.screen);
        if (dishes.length === 0) return state;
        const clamped = Math.min(Math.max(0, state.dishSelected), dishes.length - 1);
        return {
          ...state,
          dishSelected: clamped,
          dishActivated: clamped,
          dishActivationCount: state.dishActivationCount + 1,
        };
      }
      return state;
    }

    case "reset":
      if (isCategoryScreen(state.screen)) {
        return {
          ...state,
          screen: "screen3_1",
          ended: true,
          dishSelected: 0,
          dishActivated: null,
        };
      }
      if (state.screen === "screen3_1" && state.ended) {
        return { ...initialState, restart: state.restart + 1 };
      }
      return state;

    case "end":
      if (state.screen !== action.screen || state.restart !== action.restart) return state;
      if (state.screen === "screen1") {
        return { ...state, screen: "screen2", ended: false };
      }
      if (state.screen === "screen2") {
        return { ...state, screen: "screen3", ended: false };
      }
      if (state.screen === "screen3") {
        return { ...state, screen: "screen3_1", ended: false };
      }
      return { ...state, ended: true };

    case "select": {
      if (
        state.screen !== "screen3_1" ||
        !state.ended ||
        !Number.isInteger(action.index) ||
        action.index < 0 ||
        action.index >= sections.length
      ) {
        return state;
      }
      const target = categoryScreens[action.index];
      if (target) {
        return {
          ...state,
          screen: target,
          ended: false,
          selected: action.index,
          dishSelected: 0,
          dishActivated: null,
        };
      }
      return { ...state, selected: action.index };
    }

    case "activateDish": {
      if (!isCategoryScreen(state.screen) || !state.ended) return state;
      const dishes = getCategoryDishes(state.screen);
      if (!Number.isInteger(action.index) || action.index < 0 || action.index >= dishes.length) {
        return state;
      }
      return {
        ...state,
        dishSelected: action.index,
        dishActivated: action.index,
        dishActivationCount: state.dishActivationCount + 1,
      };
    }

    case "move": {
      if (state.screen === "screen3_1" && state.ended) {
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
      if (isCategoryScreen(state.screen) && state.ended) {
        const dishes = getCategoryDishes(state.screen);
        if (dishes.length === 0) return state;
        if (action.direction === "up") {
          const next = Math.max(0, state.dishSelected - 1);
          return next === state.dishSelected
            ? state
            : { ...state, dishSelected: next, dishActivated: null };
        }
        if (action.direction === "down") {
          const next = Math.min(dishes.length - 1, state.dishSelected + 1);
          return next === state.dishSelected
            ? state
            : { ...state, dishSelected: next, dishActivated: null };
        }
      }
      return state;
    }
  }
}
