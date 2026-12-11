import { useMemo, useState } from "react";
import { FiArrowLeft, FiCheck, FiEdit3, FiRefreshCw, FiSlash } from "react-icons/fi";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  Alert,
  Button,
  Card,
  ErrorState,
  PageHeader,
  Skeleton,
  useToast,
} from "@/common/components/ui";
import { adminSubmissionApi } from "../api/adminSubmissionApi";
import ScanFindings from "../components/ScanFindings";
import ScanRetryDialog from "../components/ScanRetryDialog";
import ScanStatusBadge from "../components/ScanStatusBadge";
import ScanSummary from "../components/ScanSummary";
import SubmissionReviewDialog from "../components/SubmissionReviewDialog";
import SubmissionSnapshot from "../components/SubmissionSnapshot";
import SubmissionStatusBadge from "../components/SubmissionStatusBadge";
import SubmissionWorkflowPreview from "../components/SubmissionWorkflowPreview";
import { useAdminSubmission } from "../hooks/useAdminSubmission";
import { useAdminSubmissionReferences } from "../hooks/useAdminSubmissionReferences";
import { useNodeCatalog } from "@/features/publisher/pages/workflow/hooks/useNodeCatalog";
import { toAdminSubmissionError } from "../model/adminSubmissionError";
import { formatAdminSubmissionDate } from "../model/adminSubmissionPresentation";
import { isSubmissionUuid } from "../model/adminSubmissionQuery";
import { reviewEligibility } from "../model/adminSubmissionReview";
import frame from "../../../components/layout/AdminPage.module.css";

const DECISION_TOAST = {
  APPROVE: ["Submission approved", "The release build has been queued."],
  REQUEST_CHANGES: ["Changes requested", "The publisher can see your message."],
  REJECT: ["Submission rejected", "The publisher can see your message."],
};

const Shell = ({ backTo, children }) => (
  <div className={frame.page}>
    <div className={frame.inner}>
      <Link className={frame.back} to={backTo}>
        <FiArrowLeft aria-hidden="true" /> Submission Review
      </Link>
      {children}
    </div>
  </div>
);

function decisionHeading(submission, eligibility) {
  if (["APPROVED", "CHANGES_REQUESTED", "REJECTED"].includes(submission.status)) {
    return ["Review done", "This submission is closed and can no longer be changed."];
  }
  if (eligibility.canReview) {
    return ["Ready for your decision", "Check the scan, listing and workflow, then decide."];
  }
  if (eligibility.canRetryScan) {
    return ["Scan needs attention", "The scan did not finish. Run it again before reviewing."];
  }
  return ["Waiting for the scan", "You can review once the automatic scan has finished."];
}

export default function AdminSubmissionDetailPage() {
  const { submissionId } = useParams();
  const location = useLocation();
  const toast = useToast();
  const detail = useAdminSubmission(submissionId);
  const nodeCatalog = useNodeCatalog();
  const [dialog, setDialog] = useState(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);
  const references = useAdminSubmissionReferences({
    userIds: [detail.data?.createdById, detail.data?.updatedById],
    publisherAccountId: detail.data?.productSnapshot?.publisherAccountId,
    projectId: detail.data?.productSnapshot?.projectId,
  });
  const backTo =
    typeof location.state?.from === "string" && location.state.from.startsWith("/admin/submissions")
      ? location.state.from
      : "/admin/submissions";
  const eligibility = useMemo(() => reviewEligibility(detail.data), [detail.data]);

  if (!isSubmissionUuid(submissionId)) {
    return (
      <Shell backTo="/admin/submissions">
        <ErrorState title="Submission not found" message="The link has an invalid submission ID." />
      </Shell>
    );
  }

  const openDialog = (name) => {
    setDialog(name);
    setActionError(null);
  };

  const closeDialog = () => {
    if (busy) return;
    setDialog(null);
    setActionError(null);
  };

  const retryScan = async () => {
    setBusy(true);
    setActionError(null);
    try {
      await adminSubmissionApi.retryScan(submissionId);
      await detail.refetch();
      setDialog(null);
      toast.success("Scan requested", "The page will show the result when the scan finishes.");
    } catch (error) {
      const mapped = toAdminSubmissionError(error, "Unable to restart this scan.");
      await detail.refetch();
      setActionError(mapped);
    } finally {
      setBusy(false);
    }
  };

  const submitReview = async (request) => {
    setBusy(true);
    setActionError(null);
    try {
      await adminSubmissionApi.review(submissionId, request);
      await detail.refetch();
      setDialog(null);
      const [title, body] = DECISION_TOAST[request.decision] ?? ["Decision saved", ""];
      toast.success(title, body);
    } catch (error) {
      const mapped = toAdminSubmissionError(error, "Unable to save this decision.");
      if (mapped.uncertain || mapped.conflict) await detail.refetch();
      setActionError(mapped);
    } finally {
      setBusy(false);
    }
  };

  if (detail.loading && !detail.data) {
    return (
      <Shell backTo={backTo}>
        <Skeleton height={56} />
        <Skeleton height={240} />
      </Shell>
    );
  }

  if (detail.error || !detail.data) {
    return (
      <Shell backTo={backTo}>
        <ErrorState
          title={detail.error?.kind === "forbidden" ? "Permission required" : "Submission unavailable"}
          message={detail.error?.message}
          onRetry={detail.error?.kind === "forbidden" ? undefined : detail.refetch}
        />
      </Shell>
    );
  }

  const submission = detail.data;
  const scanSummary = submission.scanResult?.summary ?? null;
  const [heading, headingHint] = decisionHeading(submission, eligibility);
  const reviewer = submission.updatedById
    ? references.users[submission.updatedById]?.name ?? "…"
    : "Not reviewed yet";

  return (
    <Shell backTo={backTo}>
      <PageHeader
        title={submission.productSnapshot.name}
        description={submission.productSnapshot.shortDescription}
        meta={
          <span className={frame.badges}>
            <SubmissionStatusBadge status={submission.status} />
            <ScanStatusBadge status={submission.scanStatus} />
            <span className={frame.sub}>
              Submission #{submission.number} · v{submission.releaseRequest.version} · submitted{" "}
              {formatAdminSubmissionDate(submission.createdAt)}
            </span>
          </span>
        }
        actions={
          <Button
            variant="secondary"
            leftIcon={<FiRefreshCw />}
            onClick={detail.refetch}
            loading={detail.loading}
          >
            Refresh
          </Button>
        }
      />

      <div className={frame.detailLayout}>
        <div className={frame.main}>
          <Card
            title="Automatic scan"
            description={submission.scannerVersion ? `Scanner ${submission.scannerVersion}` : undefined}
          >
            <div className={frame.stackLg}>
              <ScanSummary summary={scanSummary} />
              {scanSummary?.truncated ? (
                <Alert tone="warning" title="Findings were cut short">
                  The scanner stopped listing findings early. Don't assume the rest passed.
                </Alert>
              ) : null}
              {submission.scanResult ? (
                <ScanFindings
                  findings={submission.scanResult.findings}
                  revision={submission.workflowRevision}
                  submissionId={submission.id}
                  catalog={nodeCatalog.data}
                />
              ) : (
                <p className={frame.muted}>
                  No scan result yet (status: {submission.scanStatus.toLowerCase()}).
                </p>
              )}
            </div>
          </Card>

          {submission.reviewFeedback ? (
            <Card
              title="Previous decision"
              description={`Sent to the publisher ${formatAdminSubmissionDate(submission.reviewedAt)}`}
            >
              <div className={frame.stackLg}>
                <p className={frame.prose}>{submission.reviewFeedback.summary}</p>
                {submission.reviewFeedback.items.length ? (
                  <ol className={frame.stackLg}>
                    {submission.reviewFeedback.items.map((item, index) => (
                      <li key={`${item.nodeId ?? "general"}:${index}`}>
                        <span className={frame.prose}>{item.message}</span>
                        {item.nodeId ? <span className={frame.sub}> · node {item.nodeId}</span> : null}
                      </li>
                    ))}
                  </ol>
                ) : null}
              </div>
            </Card>
          ) : null}

          <SubmissionSnapshot submission={submission} />
          <SubmissionWorkflowPreview
            revision={submission.workflowRevision}
            submissionId={submission.id}
            catalogState={nodeCatalog}
          />
        </div>

        <aside className={frame.side} aria-label="Decision">
          <Card title={heading} description={headingHint}>
            <div className={frame.actionList}>
              {eligibility.canReview ? (
                <>
                  <Button
                    leftIcon={<FiCheck />}
                    disabled={!eligibility.canApprove}
                    onClick={() => openDialog("APPROVE")}
                  >
                    Approve
                  </Button>
                  <Button
                    variant="secondary"
                    leftIcon={<FiEdit3 />}
                    onClick={() => openDialog("REQUEST_CHANGES")}
                  >
                    Request changes
                  </Button>
                  <Button variant="danger" leftIcon={<FiSlash />} onClick={() => openDialog("REJECT")}>
                    Reject
                  </Button>
                </>
              ) : null}
              {eligibility.canRetryScan ? (
                <Button variant="secondary" leftIcon={<FiRefreshCw />} onClick={() => openDialog("retry")}>
                  {submission.scanStatus === "QUEUED" ? "Send scan again" : "Run scan again"}
                </Button>
              ) : null}
              {submission.scanStatus === "FAILED" && submission.status === "READY_FOR_REVIEW" ? (
                <p className={frame.sub}>Approve is off because the scan failed.</p>
              ) : null}
            </div>
          </Card>

          <Card title="Details">
            <dl className={frame.facts}>
              <div>
                <dt>Publisher</dt>
                <dd>{references.publisher?.name ?? "…"}</dd>
              </div>
              <div>
                <dt>Project</dt>
                <dd>{references.project?.name ?? "…"}</dd>
              </div>
              <div>
                <dt>Submitted by</dt>
                <dd>{references.users[submission.createdById]?.name ?? "…"}</dd>
              </div>
              <div>
                <dt>Reviewer</dt>
                <dd>{reviewer}</dd>
              </div>
              <div>
                <dt>Scan attempt</dt>
                <dd>{submission.scanAttempt}</dd>
              </div>
            </dl>
          </Card>
        </aside>
      </div>

      {dialog === "retry" ? (
        <ScanRetryDialog
          submission={submission}
          busy={busy}
          error={actionError}
          onConfirm={retryScan}
          onClose={closeDialog}
        />
      ) : null}
      {["APPROVE", "REQUEST_CHANGES", "REJECT"].includes(dialog) ? (
        <SubmissionReviewDialog
          submission={submission}
          initialDecision={dialog}
          eligibility={eligibility}
          busy={busy}
          error={actionError}
          onSubmit={submitReview}
          onClose={closeDialog}
        />
      ) : null}
    </Shell>
  );
}
