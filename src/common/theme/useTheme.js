import { useThemeStore } from "./themeStore";

/** Theme state: `theme` is the applied theme, `toggleTheme` flips the saved preference. */
export function useTheme() {
  const preference = useThemeStore((s) => s.preference);
  const togglePreference = useThemeStore((s) => s.togglePreference);

  return {
    theme: preference,
    preference,
    toggleTheme: togglePreference,
  };
}
