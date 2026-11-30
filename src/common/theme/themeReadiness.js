/**
 * Routes whose pages are built on the design tokens and look right in both
 * themes. Pages not listed here still use hard-coded dark colors, so they are
 * always shown in the dark theme and the theme toggle is hidden there.
 *
 * Each redesign phase adds its routes here.
 * Keep THEMED_PATH_PREFIXES in sync with the inline script in index.html.
 */
export const THEMED_PATH_PREFIXES = ["/design-system"];

export const isThemeReadyPath = (pathname = "/") =>
  THEMED_PATH_PREFIXES.some(
    (prefix) =>
      pathname === prefix ||
      pathname.startsWith(prefix.endsWith("/") ? prefix : `${prefix}/`),
  );
