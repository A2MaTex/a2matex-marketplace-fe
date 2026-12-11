import { StatusBadge } from "@/common/components/ui";

/** Current marketplace status of the product an order or entitlement refers to. */
export default function ProductStatusBadge({ status }) {
  if (!status || status === "ACTIVE") return null;
  return <StatusBadge status={status} label={`Product ${status.toLowerCase()}`} />;
}
