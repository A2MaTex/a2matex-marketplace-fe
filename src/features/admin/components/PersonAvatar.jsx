import { useState } from "react";
import { buildMarketplaceImageUrl } from "@/features/marketplace/utils/marketplaceMedia";
import frame from "./layout/AdminPage.module.css";

const initialsOf = (name) =>
  String(name || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

/** Round avatar for a user or publisher: their image, or their initials. */
export default function PersonAvatar({ name, staticId, large = false }) {
  const [failed, setFailed] = useState(false);
  const className = `${frame.avatar} ${large ? frame.avatarLg : ""}`;
  if (!staticId || failed) {
    return (
      <span className={className} aria-hidden="true">
        {initialsOf(name)}
      </span>
    );
  }
  return (
    <img
      className={className}
      src={buildMarketplaceImageUrl(staticId, "small")}
      alt=""
      onError={() => setFailed(true)}
    />
  );
}
