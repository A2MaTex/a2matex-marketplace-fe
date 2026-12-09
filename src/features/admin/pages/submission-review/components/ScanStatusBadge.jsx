import { StatusBadge } from "@/common/components/ui";
import { formatScanStatus } from "../model/adminSubmissionPresentation";

export default function ScanStatusBadge({ status }) {
  return <StatusBadge status={status ?? "UNKNOWN"} label={formatScanStatus(status)} />;
}
