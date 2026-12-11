import { useCallback, useEffect, useState } from "react";
import { staticApi } from "@/common/api/static/staticApi";

/**
 * Loads the current desktop release (Launcher or Studio) and downloads it.
 *
 * @param {() => Promise<any>} fetchCurrent API call for the current release
 * @param {(response) => object|null} parseRelease returns the release or null if invalid
 * @param {(error) => boolean} isNotFoundError true when no active release exists
 * @returns {{ status: "loading"|"ready"|"unavailable"|"error", release, reload,
 *            download, downloadStatus: "idle"|"loading"|"error" }}
 */
export function useDesktopRelease({ fetchCurrent, parseRelease, isNotFoundError, label }) {
  const [state, setState] = useState({ status: "loading", release: null });
  const [downloadStatus, setDownloadStatus] = useState("idle");

  const load = useCallback(async () => {
    try {
      const release = parseRelease(await fetchCurrent());
      return release ? { status: "ready", release } : { status: "error", release: null };
    } catch (error) {
      if (isNotFoundError(error)) return { status: "unavailable", release: null };
      console.error(`Unable to load the current ${label} release.`, error);
      return { status: "error", release: null };
    }
  }, [fetchCurrent, parseRelease, isNotFoundError, label]);

  useEffect(() => {
    let active = true;
    load().then((next) => {
      if (active) setState(next);
    });
    return () => {
      active = false;
    };
  }, [load]);

  const reload = useCallback(() => {
    setState({ status: "loading", release: null });
    load().then(setState);
  }, [load]);

  const download = useCallback(async () => {
    if (state.status !== "ready" || !state.release?.staticId) return;
    setDownloadStatus("loading");
    try {
      const response = await staticApi.getFileDownloadUrl(state.release.staticId);
      const data = response?.data?.data;
      const url = new URL(data?.downloadUrl);
      if (url.protocol !== "https:" && url.protocol !== "http:") {
        throw new Error("The download service returned an unsafe URL.");
      }
      const anchor = document.createElement("a");
      anchor.href = url.toString();
      if (data.fileName) anchor.download = data.fileName;
      anchor.rel = "noopener";
      anchor.style.display = "none";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setDownloadStatus("idle");
    } catch (error) {
      console.error(`Unable to prepare the ${label} download.`, error);
      setDownloadStatus("error");
    }
  }, [state, label]);

  return { ...state, reload, download, downloadStatus };
}
