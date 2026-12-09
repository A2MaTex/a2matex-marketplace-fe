import { useMemo } from "react";
import { FiAlertCircle, FiAlertTriangle, FiArrowUpRight, FiInfo } from "react-icons/fi";
import { Link } from "react-router-dom";
import { getErrorCodeMessage } from "@/constants/errorCodeMessages";
import {
  buildSubmissionNodeIndex,
  decodeSubmissionWorkflowRevision,
  resolveSubmissionNode,
} from "../model/adminSubmissionWorkflow";
import { compactId } from "../model/adminSubmissionPresentation";
import JsonInspector from "./JsonInspector";
import frame from "../../../components/layout/AdminPage.module.css";
import styles from "../page/SubmissionReview.module.css";

const GROUPS = [
  { severity: "ERROR", label: "Errors", icon: FiAlertCircle },
  { severity: "WARNING", label: "Warnings", icon: FiAlertTriangle },
  { severity: "INFO", label: "Notes", icon: FiInfo },
];

export default function ScanFindings({ findings, revision, submissionId, catalog }) {
  const nodeIndex = useMemo(() => {
    try {
      return buildSubmissionNodeIndex(decodeSubmissionWorkflowRevision(revision), catalog);
    } catch {
      return new Map();
    }
  }, [catalog, revision]);

  if (!findings.length) {
    return <p className={frame.muted}>The scanner found no issues.</p>;
  }
  return (
    <div className={frame.stackLg}>
      {GROUPS.map(({ severity, label, icon: Icon }) => {
        const items = findings.filter((finding) => finding.severity === severity);
        if (!items.length) return null;
        return (
          <section key={severity} className={`${styles.group} ${styles[severity.toLowerCase()]}`}>
            <h3 className={styles.groupTitle}>
              <Icon aria-hidden="true" />
              {label}
              <span className={frame.sub}>{items.length}</span>
            </h3>
            <ol className={styles.findings}>
              {items.map((finding, index) => {
                const node = finding.nodeId ? resolveSubmissionNode(nodeIndex, finding.nodeId) : null;
                return (
                  <li key={`${finding.code}:${finding.nodeId ?? "global"}:${index}`}>
                    <strong title={`Code: ${finding.code}`}>
                      {getErrorCodeMessage(finding.code, "The scanner found a problem.")}
                    </strong>
                    {finding.message ? <p className={frame.sub}>{finding.message}</p> : null}
                    {finding.nodeId ? (
                      node ? (
                        <Link
                          className={styles.nodeLink}
                          to={`/admin/submissions/${submissionId}/workflows/${encodeURIComponent(node.workflowKey)}?node=${encodeURIComponent(node.id)}`}
                          title={`Node ID: ${node.id}`}
                        >
                          {node.name} · {node.type} · {node.workflowLabel}
                          {node.ambiguous ? " · duplicate ID" : ""}
                          <FiArrowUpRight aria-hidden="true" />
                        </Link>
                      ) : (
                        <span className={frame.sub} title={finding.nodeId}>
                          Node {compactId(finding.nodeId)} is not in the submitted workflow
                        </span>
                      )
                    ) : (
                      <span className={frame.sub}>Applies to the whole submission</span>
                    )}
                    {finding.details ? (
                      <JsonInspector title="Scanner details" value={finding.details} />
                    ) : null}
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
