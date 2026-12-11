import { useEffect, useMemo } from "react";
import { FiRefreshCw, FiUsers } from "react-icons/fi";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  Button,
  EmptyState,
  PageHeader,
  Pagination,
  Table,
  TabPanel,
  Tabs,
} from "@/common/components/ui";
import { formatCommerceDate } from "@/features/commerce/model/date";
import PersonAvatar from "../../../components/PersonAvatar";
import AdminUserStatusBadge from "../../user-manage/components/AdminUserStatusBadge";
import PublisherStatusBadge from "../components/PublisherStatusBadge";
import { useAdminPublishers } from "../hooks/useAdminPublishers";
import {
  buildAdminPublisherQuery,
  publisherFiltersToSearchParams,
  readAdminPublisherFilters,
} from "../model/adminPublisherContract";
import frame from "../../../components/layout/AdminPage.module.css";

const TABS = [
  { id: "ALL", label: "All" },
  { id: "ACTIVE", label: "Active" },
  { id: "BLOCKED", label: "Blocked" },
];

const date = (value) => (value ? formatCommerceDate(value) : <span className={frame.sub}>—</span>);

/** Admin: publisher accounts, with block / unblock on the detail page. */
export default function AdminPublishersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const searchKey = searchParams.toString();
  const filters = useMemo(
    () => readAdminPublisherFilters(new URLSearchParams(searchKey)),
    [searchKey],
  );
  const query = useMemo(() => buildAdminPublisherQuery(filters), [filters]);
  const publishers = useAdminPublishers({ query });
  const from = `${location.pathname}${location.search}`;

  useEffect(() => {
    if (
      publishers.loading ||
      publishers.error ||
      filters.page <= 1 ||
      (publishers.data.totalPages > 0 && filters.page <= publishers.data.totalPages)
    ) {
      return;
    }
    setSearchParams(
      publisherFiltersToSearchParams({ ...filters, page: Math.max(publishers.data.totalPages, 1) }),
      { replace: true },
    );
  }, [filters, publishers.data.totalPages, publishers.error, publishers.loading, setSearchParams]);

  const activeTab = filters.status || "ALL";

  return (
    <div className={frame.page}>
      <div className={frame.inner}>
        <PageHeader
          title="Publisher Moderation"
          description="Publisher accounts, whether they accepted the current Publisher Terms, and whether they are blocked."
          actions={
            <Button
              variant="secondary"
              leftIcon={<FiRefreshCw />}
              onClick={publishers.refetch}
              loading={publishers.loading}
            >
              Refresh
            </Button>
          }
        />

        <div>
          <Tabs
            id="publisher-status"
            label="Publisher status"
            value={activeTab}
            onChange={(id) =>
              setSearchParams(
                publisherFiltersToSearchParams({ ...filters, status: id === "ALL" ? "" : id, page: 1 }),
              )
            }
            items={TABS}
          />
          <TabPanel tabsId="publisher-status" id={activeTab} className={frame.panel}>
            <Table
              caption="Publishers"
              loading={publishers.loading}
              error={publishers.error?.message}
              onRetry={publishers.error?.retryable ? publishers.refetch : undefined}
              rows={publishers.data.items}
              rowKey={(row) => row.id}
              onRowClick={(publisher) => navigate(`/admin/publishers/${publisher.id}`, { state: { from } })}
              empty={
                <EmptyState
                  icon={<FiUsers />}
                  title="No publishers"
                  description={filters.status === "BLOCKED" ? "No publisher is blocked." : "No publisher matches this filter."}
                />
              }
              columns={[
                {
                  key: "publisher",
                  header: "Publisher",
                  render: (publisher) => {
                    const name = publisher.profile?.fullName || publisher.user.username;
                    return (
                      <span className={frame.entity}>
                        <PersonAvatar name={name} staticId={publisher.profile?.avatarStaticId} />
                        <span className={frame.stack}>
                          <strong>{name}</strong>
                          <span className={frame.sub}>
                            @{publisher.user.username}
                            {publisher.profile?.email ? ` · ${publisher.profile.email}` : ""}
                          </span>
                        </span>
                      </span>
                    );
                  },
                },
                { key: "status", header: "Publisher", render: (p) => <PublisherStatusBadge status={p.status} /> },
                { key: "user", header: "User account", render: (p) => <AdminUserStatusBadge status={p.user.status} /> },
                { key: "activated", header: "Activated", render: (p) => date(p.activatedAt) },
                { key: "blocked", header: "Blocked", render: (p) => date(p.blockedAt) },
              ]}
            />
            {publishers.data.totalPages > 1 ? (
              <div className={frame.pagination}>
                <Pagination
                  page={publishers.data.page}
                  pageCount={publishers.data.totalPages}
                  total={publishers.data.totalItems}
                  pageSize={publishers.data.pageSize}
                  onChange={(page) => setSearchParams(publisherFiltersToSearchParams({ ...filters, page }))}
                />
              </div>
            ) : null}
          </TabPanel>
        </div>
      </div>
    </div>
  );
}
