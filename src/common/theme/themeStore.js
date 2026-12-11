import { create } from "zustand";

export const THEME_STORAGE_KEY = "a2m-theme";
export const THEMES = Object.freeze({ LIGHT: "light", DARK: "dark" });

const readStoredTheme = () => {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return stored === THEMES.DARK ? THEMES.DARK : THEMES.LIGHT;
  } catch {
    return THEMES.LIGHT;
  }
};

/** The user's chosen theme. Light is the default for first-time visitors. */
export const useThemeStore = create((set, get) => ({
  preference: readStoredTheme(),

  setPreference: (preference) => {
    const next = preference === THEMES.DARK ? THEMES.DARK : THEMES.LIGHT;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage can be blocked (private mode); the choice then lasts for this tab only.
    }
    set({ preference: next });
  },

  togglePreference: () =>
    get().setPreference(
      get().preference === THEMES.DARK ? THEMES.LIGHT : THEMES.DARK,
    ),
}));
