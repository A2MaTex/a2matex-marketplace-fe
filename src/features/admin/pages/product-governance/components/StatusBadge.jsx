import { StatusBadge as KitStatusBadge } from "@/common/components/ui";

const LABELS = {
  DRAFT: "Draft",
  ACTIVE: "Active",
  SUSPENDED: "Suspended",
  ARCHIVED: "Archived",
  BUILDING: "Building",
  PUBLISHED: "Published",
  BUILD_FAILED: "Build failed",
  DISABLED: "Disabled",
};

export default function StatusBadge({ status, current = false }) {
  if (!status) return null;
  const label = `${LABELS[status] || status}${current ? " · current" : ""}`;
  return <KitStatusBadge status={status} label={label} />;
}
