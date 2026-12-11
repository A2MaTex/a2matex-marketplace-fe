import { StatusBadge } from "@/common/components/ui";

const LABELS = { ACTIVE: "Active", EXPIRED: "Expired", REVOKED: "Revoked" };

export default function EntitlementStatusBadge({ status }) {
  return <StatusBadge status={status} label={LABELS[status]} />;
}
