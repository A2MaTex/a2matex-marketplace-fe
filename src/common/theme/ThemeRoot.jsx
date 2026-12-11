import { useLayoutEffect } from "react";
import { Outlet } from "react-router-dom";
import { useTheme } from "./useTheme";
import { ToastProvider } from "@/common/components/ui/Toast/Toast";

/** Root route element: applies the theme to <html> and hosts app-wide UI. */
export default function ThemeRoot() {
  const { theme } = useTheme();

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  return (
    <ToastProvider>
      <Outlet />
    </ToastProvider>
  );
}
