import { StatusBadge } from "@/common/components/ui";
import { SUBMISSION_STATUS_LABELS } from "../model/adminSubmissionPresentation";

export default function SubmissionStatusBadge({ status }) {
  return <StatusBadge status={status} label={SUBMISSION_STATUS_LABELS[status]} />;
}
