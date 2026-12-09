import { StatusBadge } from "@/common/components/ui";

export default function AdminEntitlementStatus({ status, label }) {
  return <StatusBadge status={status} label={label} />;
}
