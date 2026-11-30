import { useLocation } from "react-router-dom";
import { THEMES, useThemeStore } from "./themeStore";
import { isThemeReadyPath } from "./themeReadiness";

/**
 * Theme state for the current route.
 * `theme` is what is applied; `canToggle` is false on pages that are not
 * migrated to the design tokens yet (they are always dark).
 */
export function useTheme() {
  const { pathname } = useLocation();
  const preference = useThemeStore((s) => s.preference);
  const togglePreference = useThemeStore((s) => s.togglePreference);
  const canToggle = isThemeReadyPath(pathname);

  return {
    theme: canToggle ? preference : THEMES.DARK,
    preference,
    canToggle,
    toggleTheme: togglePreference,
  };
}
