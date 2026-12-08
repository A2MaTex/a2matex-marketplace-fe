import { lazy, Suspense } from "react";
import { Spinner } from "@/common/components/ui";

const WorkflowWorkspace = lazy(() => import("./WorkflowWorkspace"));

const loading = (
  <div
    role="status"
    style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center", gap: 8 }}
  >
    <Spinner />
    <span style={{ color: "var(--color-text-muted)" }}>Loading the workflow viewer…</span>
  </div>
);

const WorkflowWorkspaceRoute = () => (
  <Suspense fallback={loading}>
    <WorkflowWorkspace />
  </Suspense>
);

export default WorkflowWorkspaceRoute;
