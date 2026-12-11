import { studioReleaseApi } from "./api/api";
import { STUDIO_RELEASES_PREFIX } from "@/constants/static";

const STRICT_SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

export const studioReleaseConfig = {
  api: studioReleaseApi,
  kindLabel: "Studio",
  productName: "Studio",
  description: "The Windows installer publishers download. Only one release is live at a time; make an older one live to roll back.",
  supportsDeactivate: true,
  uploadEnabled: true,
  uploadPrefix: STUDIO_RELEASES_PREFIX,
  artifactContentType: "application/x-msdownload",
  accept: ".exe",
  artifactHint: "Windows installer (.exe)",
  versionPlaceholder: "2.5.0",
  canEditVersion: (release) => !release.isActive,
  validateVersion: (value) =>
    STRICT_SEMVER.test(value.trim())
      ? null
      : "Use a version like 2.5.0 (numbers only, no \"v\").",
  validateArtifact: (file) =>
    file.name.toLowerCase().endsWith(".exe")
      ? null
      : "Choose a Windows installer (.exe).",
};
