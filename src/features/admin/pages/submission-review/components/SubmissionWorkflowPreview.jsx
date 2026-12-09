import { useMemo } from "react";
import { FiArrowUpRight } from "react-icons/fi";
import { Alert, Button, Card } from "@/common/components/ui";
import WorkflowCanvas from "@/features/publisher/pages/workflow/WorkflowCanvas";
import {
  decodeSubmissionWorkflowRevision,
  selectSubmissionWorkflow,
} from "../model/adminSubmissionWorkflow";
import JsonInspector from "./JsonInspector";
import frame from "../../../components/layout/AdminPage.module.css";
import styles from "../page/SubmissionReview.module.css";

export default function SubmissionWorkflowPreview({ revision, submissionId, catalogState }) {
  const decoded = useMemo(() => {
    try {
      return { data: decodeSubmissionWorkflowRevision(revision), error: null };
    } catch (error) {
      return { data: null, error };
    }
  }, [revision]);

  const workflow = decoded.data
    ? selectSubmissionWorkflow(decoded.data, decoded.data.entryWorkflowKey)
    : null;

  return (
    <Card
      title="Workflow"
      description={
        workflow
          ? `${workflow.label} · ${workflow.document.nodes.length} nodes · ${workflow.document.edges.length} connections · draft v${revision.sourceDraftVersion}`
          : `Draft v${revision.sourceDraftVersion}`
      }
      actions={
        workflow ? (
          <Button
            size="sm"
            variant="secondary"
            rightIcon={<FiArrowUpRight />}
            to={`/admin/submissions/${submissionId}/workflows/${encodeURIComponent(workflow.key)}`}
          >
            Open full workflow
          </Button>
        ) : null
      }
    >
      <div className={frame.stackLg}>
        {decoded.error || !workflow ? (
          <Alert tone="warning" title="Preview unavailable">
            {decoded.error?.message || "The submission has no workflow."}
          </Alert>
        ) : (
          <>
            {catalogState.error ? (
              <p className={frame.sub}>Node catalog unavailable; node names from the submission are shown.</p>
            ) : null}
            <div className={styles.canvas}>
              <WorkflowCanvas
                workflow={workflow.document}
                catalog={catalogState.data}
                graphKey={`${revision.id}:${revision.contentHash}:${workflow.key}`}
                preview
              />
            </div>
          </>
        )}
        <div className={styles.jsonGrid}>
          <JsonInspector title="Input schema" value={revision.inputSchema} />
          <JsonInspector title="Capabilities" value={revision.capabilityManifest} />
          <JsonInspector title="Validation summary" value={revision.validationSummary} />
          <JsonInspector title="Node definitions" value={revision.nodeDefinitionManifest} />
        </div>
      </div>
    </Card>
  );
}
