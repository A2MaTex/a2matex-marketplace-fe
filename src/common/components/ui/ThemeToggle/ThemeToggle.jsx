import { FiMoon, FiSun } from "react-icons/fi";
import { IconButton } from "../Button/Button";
import { useTheme } from "@/common/theme/useTheme";

/** Hidden on pages that are not migrated to the design tokens yet (always dark). */
export function ThemeToggle({ size = "md" }) {
  const { theme, canToggle, toggleTheme } = useTheme();
  if (!canToggle) return null;
  const dark = theme === "dark";
  return (
    <IconButton
      size={size}
      icon={dark ? <FiSun /> : <FiMoon />}
      label={dark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={toggleTheme}
    />
  );
}
