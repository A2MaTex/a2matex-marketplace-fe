import { useCallback, useEffect, useMemo } from "react";
import { FiRefreshCw } from "react-icons/fi";
import { useSearchParams } from "react-router-dom";
import { Alert, Button, PageHeader, TabPanel, Tabs } from "@/common/components/ui";
import AdminSubmissionTable from "../components/AdminSubmissionTable";
import { useAdminSubmissions } from "../hooks/useAdminSubmissions";
import { SUBMISSION_STATUS_LABELS } from "../model/adminSubmissionPresentation";
import {
  ADMIN_SUBMISSION_STATUSES,
  buildAdminSubmissionSearchParams,
  readAdminSubmissionQuery,
  withAdminSubmissionQuery,
} from "../model/adminSubmissionQuery";
import frame from "../../../components/layout/AdminPage.module.css";

const TABS = [
  { id: "ALL", label: "All" },
  ...ADMIN_SUBMISSION_STATUSES.map((status) => ({
    id: status,
    label: SUBMISSION_STATUS_LABELS[status],
  })),
];

/** Admin: queue of publisher submissions waiting for a review decision. */
export default function AdminSubmissionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchKey = searchParams.toString();
  const query = useMemo(
    () => readAdminSubmissionQuery(new URLSearchParams(searchKey)),
    [searchKey],
  );
  const submissions = useAdminSubmissions(query);

  const updateQuery = useCallback(
    (patch, options) => {
      const next = withAdminSubmissionQuery(query, patch);
      setSearchParams(buildAdminSubmissionSearchParams(next), options);
    },
    [query, setSearchParams],
  );

  useEffect(() => {
    if (
      !submissions.loading &&
      !submissions.error &&
      query.page > 1 &&
      query.page > submissions.data.totalPages
    ) {
      updateQuery({ page: Math.max(submissions.data.totalPages, 1) }, { replace: true });
    }
  }, [query.page, submissions.data.totalPages, submissions.error, submissions.loading, updateQuery]);

  const forbidden = submissions.error?.kind === "forbidden";
  const activeTab = query.status || "ALL";

  return (
    <div className={frame.page}>
      <div className={frame.inner}>
        <PageHeader
          title="Submission Review"
          description="Check what publishers submitted (listing, scan results and workflow), then approve, request changes or reject."
          actions={
            <Button
              variant="secondary"
              leftIcon={<FiRefreshCw />}
              onClick={submissions.refetch}
              loading={submissions.loading}
            >
              Refresh
            </Button>
          }
        />

        {query.productId ? (
          <Alert
            tone="info"
            title="Filtered to one product"
            action={
              <Button size="sm" variant="secondary" onClick={() => updateQuery({ productId: "" })}>
                Show all products
              </Button>
            }
          >
            Only submissions for product <code>{query.productId}</code> are shown.
          </Alert>
        ) : null}

        <div>
          <Tabs
            id="submission-status"
            label="Review status"
            value={activeTab}
            onChange={(id) => updateQuery({ status: id === "ALL" ? "" : id })}
            items={TABS}
          />
          <TabPanel tabsId="submission-status" id={activeTab} className={frame.panel}>
            {forbidden ? (
              <Alert tone="danger" title="Permission required">
                {submissions.error.message}
              </Alert>
            ) : (
              <AdminSubmissionTable
                data={submissions.data}
                loading={submissions.loading}
                error={submissions.error}
                onRetry={submissions.refetch}
                filtered={Boolean(query.status || query.productId)}
                onPageChange={(page) => updateQuery({ page })}
              />
            )}
          </TabPanel>
        </div>
      </div>
    </div>
  );
}
