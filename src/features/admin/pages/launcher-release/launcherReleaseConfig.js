import { releaseApi } from "./api/api";
import { LAUNCHER_RELEASES_PREFIX } from "@/constants/static";

export const launcherReleaseConfig = {
  api: releaseApi,
  kindLabel: "Launcher",
  productName: "Launcher",
  description: "The Windows installer customers download. Only one release is live at a time.",
  supportsDeactivate: false,
  uploadEnabled: true,
  uploadPrefix: LAUNCHER_RELEASES_PREFIX,
  artifactContentType: "application/x-msdownload",
  accept: ".exe",
  artifactHint: "Windows installer (.exe)",
  versionPlaceholder: "2.5.0",
  canEditVersion: () => true,
  validateVersion: (value) => {
    const normalized = value.trim();
    if (!normalized) return "Version is required.";
    if (normalized.length > 100) return "Version must be 100 characters or fewer.";
    return null;
  },
  validateArtifact: (file) =>
    file.name.toLowerCase().endsWith(".exe")
      ? null
      : "Choose a Windows installer (.exe).",
};
