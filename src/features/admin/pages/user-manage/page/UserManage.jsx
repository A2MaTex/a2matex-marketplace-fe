import { useEffect, useMemo, useState } from "react";
import { FiRefreshCw, FiUsers } from "react-icons/fi";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  FormField,
  Input,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  Table,
} from "@/common/components/ui";
import { formatCommerceDate } from "@/features/commerce/model/date";
import PersonAvatar from "../../../components/PersonAvatar";
import { useAdminUsers } from "../hooks/useAdminUsers";
import {
  ADMIN_USER_PAGE_SIZE,
  ADMIN_USER_SEARCH_MAX_LENGTH,
  buildAdminUserQuery,
  filtersToSearchParams,
  readAdminUserFilters,
} from "../model/adminUserModel";
import { toAdminUserError } from "../model/adminUserError";
import AdminUserStatusBadge from "../components/AdminUserStatusBadge";
import frame from "../../../components/layout/AdminPage.module.css";
import styles from "./UsersPage.module.css";

const FILTER_DEFAULTS = {
  q: "",
  status: "",
  role: "",
  publisherStatus: "",
  createdFrom: "",
  createdTo: "",
  page: 1,
};

const STATUS_OPTIONS = [
  { value: "", label: "Any status" },
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
  { value: "BANNED", label: "Banned" },
];
const ROLE_OPTIONS = [
  { value: "", label: "Any role" },
  { value: "CUSTOMER", label: "Customer" },
  { value: "PUBLISHER", label: "Publisher" },
  { value: "ADMIN", label: "Admin" },
];
const PUBLISHER_OPTIONS = [
  { value: "", label: "Any" },
  { value: "ACTIVE", label: "Active" },
  { value: "BLOCKED", label: "Blocked" },
];

const ROLE_LABEL = { CUSTOMER: "Customer", PUBLISHER: "Publisher", ADMIN: "Admin" };

/** Admin: find user accounts and open one to ban or restore it. */
export default function UserManage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const searchKey = searchParams.toString();
  const activeFilters = useMemo(
    () => readAdminUserFilters(new URLSearchParams(searchKey)),
    [searchKey],
  );
  const [filters, setFilters] = useState(activeFilters);
  const [filterError, setFilterError] = useState(null);
  const [syncedKey, setSyncedKey] = useState(searchKey);

  // Keep the form in step with the URL (back/forward, clear).
  if (syncedKey !== searchKey) {
    setSyncedKey(searchKey);
    setFilters(activeFilters);
  }

  const queryState = useMemo(() => {
    try {
      return { query: buildAdminUserQuery(activeFilters), error: null };
    } catch (error) {
      return {
        query: { page: activeFilters.page, pageSize: ADMIN_USER_PAGE_SIZE },
        error: toAdminUserError(error),
      };
    }
  }, [activeFilters]);
  const users = useAdminUsers({ query: queryState.query, enabled: !queryState.error });

  useEffect(() => {
    if (
      users.loading ||
      users.error ||
      queryState.error ||
      activeFilters.page <= 1 ||
      (users.data.totalPages > 0 && activeFilters.page <= users.data.totalPages)
    ) {
      return;
    }
    setSearchParams(
      filtersToSearchParams({ ...activeFilters, page: Math.max(users.data.totalPages, 1) }),
      { replace: true },
    );
  }, [activeFilters, queryState.error, setSearchParams, users.data.totalPages, users.error, users.loading]);

  const updateFilter = (name, value) => {
    setFilters((current) => ({ ...current, [name]: value, page: 1 }));
    setFilterError(null);
  };

  const applyFilters = (event) => {
    event.preventDefault();
    try {
      buildAdminUserQuery({ ...filters, page: 1 });
      setFilterError(null);
      setSearchParams(filtersToSearchParams({ ...filters, page: 1 }));
    } catch (error) {
      setFilterError(toAdminUserError(error));
    }
  };

  const clearFilters = () => {
    setFilters(FILTER_DEFAULTS);
    setFilterError(null);
    setSearchParams(new URLSearchParams());
  };

  const effectiveError = queryState.error ?? users.error;
  const hasFilters = Object.entries(activeFilters).some(
    ([key, value]) => key !== "page" && Boolean(value),
  );
  const from = `${location.pathname}${location.search}`;

  return (
    <div className={frame.page}>
      <div className={frame.inner}>
        <PageHeader
          title="Users"
          description="Every account on A2MaTeX. Open one to see its profile and history, or to ban it."
          actions={
            <Button
              variant="secondary"
              leftIcon={<FiRefreshCw />}
              onClick={users.refetch}
              loading={users.loading}
              disabled={Boolean(queryState.error)}
            >
              Refresh
            </Button>
          }
        />

        <form className={styles.filters} onSubmit={applyFilters} noValidate>
          <div className={styles.search}>
            <SearchInput
              label="Search users"
              value={filters.q}
              onChange={(event) => updateFilter("q", event.target.value)}
              maxLength={ADMIN_USER_SEARCH_MAX_LENGTH}
              placeholder="Name, username or email"
            />
          </div>
          <FormField label="Status">
            <Select
              value={filters.status}
              options={STATUS_OPTIONS}
              onChange={(event) => updateFilter("status", event.target.value)}
            />
          </FormField>
          <FormField label="Role">
            <Select
              value={filters.role}
              options={ROLE_OPTIONS}
              onChange={(event) => updateFilter("role", event.target.value)}
            />
          </FormField>
          <FormField label="Publisher">
            <Select
              value={filters.publisherStatus}
              options={PUBLISHER_OPTIONS}
              onChange={(event) => updateFilter("publisherStatus", event.target.value)}
            />
          </FormField>
          <FormField label="Joined from">
            <Input
              type="date"
              value={filters.createdFrom}
              onChange={(event) => updateFilter("createdFrom", event.target.value)}
            />
          </FormField>
          <FormField label="Joined to">
            <Input
              type="date"
              value={filters.createdTo}
              onChange={(event) => updateFilter("createdTo", event.target.value)}
            />
          </FormField>
          <div className={styles.filterActions}>
            <Button type="submit">Apply</Button>
            {hasFilters ? (
              <Button variant="ghost" onClick={clearFilters}>
                Clear
              </Button>
            ) : null}
          </div>
        </form>

        {filterError ? <Alert tone="danger">{filterError.message}</Alert> : null}

        <div>
          <Table
            caption="Users"
            loading={users.loading}
            error={effectiveError?.message}
            onRetry={effectiveError?.retryable ? users.refetch : undefined}
            rows={users.data.items}
            rowKey={(row) => row.id}
            onRowClick={(user) => navigate(`/admin/users/${user.id}`, { state: { from } })}
            empty={
              <EmptyState
                icon={<FiUsers />}
                title="No users found"
                description={hasFilters ? "Change or clear the filters." : "There are no accounts yet."}
                action={
                  hasFilters ? (
                    <Button variant="secondary" size="sm" onClick={clearFilters}>
                      Clear filters
                    </Button>
                  ) : null
                }
              />
            }
            columns={[
              {
                key: "user",
                header: "User",
                render: (user) => (
                  <span className={frame.entity}>
                    <PersonAvatar name={user.displayName || user.username} />
                    <span className={frame.stack}>
                      <strong>{user.displayName || user.username}</strong>
                      <span className={frame.sub}>
                        @{user.username} · {user.email}
                      </span>
                    </span>
                  </span>
                ),
              },
              {
                key: "roles",
                header: "Roles",
                render: (user) => (
                  <span className={frame.badges}>
                    {user.roles.map((role) => (
                      <Badge key={role} tone={role === "ADMIN" ? "info" : "neutral"}>
                        {ROLE_LABEL[role] ?? role}
                      </Badge>
                    ))}
                  </span>
                ),
              },
              { key: "status", header: "Status", render: (user) => <AdminUserStatusBadge status={user.status} /> },
              { key: "created", header: "Joined", render: (user) => formatCommerceDate(user.createdAt) },
            ]}
          />
          {!effectiveError && users.data.totalPages > 1 ? (
            <div className={frame.pagination}>
              <Pagination
                page={users.data.page}
                pageCount={users.data.totalPages}
                total={users.data.totalItems}
                pageSize={users.data.pageSize}
                onChange={(page) => setSearchParams(filtersToSearchParams({ ...activeFilters, page }))}
              />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
