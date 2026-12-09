import { FiMoon, FiSun } from "react-icons/fi";
import { IconButton } from "../Button/Button";
import { useTheme } from "@/common/theme/useTheme";

/** Switches between the light and dark theme. */
export function ThemeToggle({ size = "md" }) {
  const { theme, toggleTheme } = useTheme();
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
