import { useMemo, useState } from "react";
import { FiArrowLeft, FiRefreshCw, FiSlash, FiUserCheck } from "react-icons/fi";
import { Link, useLocation, useParams } from "react-router-dom";
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  PageHeader,
  Skeleton,
  useToast,
} from "@/common/components/ui";
import { formatCommerceDate } from "@/features/commerce/model/date";
import { safeExternalUrl } from "@/features/marketplace/utils/marketplaceLinks";
import PersonAvatar from "../../../components/PersonAvatar";
import AdminUserStatusBadge from "../../user-manage/components/AdminUserStatusBadge";
import PublisherStatusBadge from "../components/PublisherStatusBadge";
import PublisherStatusDialog from "../components/PublisherStatusDialog";
import { useAdminPublisherDetail } from "../hooks/useAdminPublisherDetail";
import frame from "../../../components/layout/AdminPage.module.css";

const when = (value) => (value ? formatCommerceDate(value, { withTime: true }) : "—");

const PROFILE_LINKS = [
  ["Website", "website"],
  ["GitHub", "github"],
  ["LinkedIn", "linkedin"],
  ["X", "twitter"],
  ["Instagram", "instagram"],
];

const TERM_TYPE = {
  PUBLISHER_TERMS: "Publisher Terms",
  CUSTOMER_TERMS: "Customer Terms",
  PRIVACY_POLICY: "Privacy Policy",
};

const Frame = ({ backTo, children }) => (
  <div className={frame.page}>
    <div className={frame.inner}>
      <Link className={frame.back} to={backTo}>
        <FiArrowLeft aria-hidden="true" /> Publisher Moderation
      </Link>
      {children}
    </div>
  </div>
);

export default function AdminPublisherDetailPage() {
  const { publisherAccountId } = useParams();
  const location = useLocation();
  const toast = useToast();
  const publisher = useAdminPublisherDetail(publisherAccountId);
  const [dialogOpen, setDialogOpen] = useState(false);
  const backTo =
    typeof location.state?.from === "string" && location.state.from.startsWith("/admin/publishers")
      ? location.state.from
      : "/admin/publishers";

  const links = useMemo(
    () =>
      publisher.data?.profile
        ? PROFILE_LINKS.map(([label, key]) => ({
            label,
            href: safeExternalUrl(publisher.data.profile[key]),
          })).filter((item) => item.href)
        : [],
    [publisher.data],
  );

  const terms = useMemo(
    () =>
      publisher.data
        ? [...publisher.data.acceptedTerms].sort(
            (left, right) => Date.parse(right.acceptedAt) - Date.parse(left.acceptedAt),
          )
        : [],
    [publisher.data],
  );

  if (publisher.loading && !publisher.data) {
    return (
      <Frame backTo={backTo}>
        <Skeleton height={56} />
        <Skeleton height={220} />
      </Frame>
    );
  }

  if (publisher.error) {
    return (
      <Frame backTo={backTo}>
        <ErrorState
          title={
            publisher.error.status === 404
              ? "Publisher not found"
              : publisher.error.status === 403
                ? "Permission required"
                : "Unable to load publisher"
          }
          message={publisher.error.message}
          onRetry={publisher.error.retryable ? publisher.refetch : undefined}
        />
      </Frame>
    );
  }

  const detail = publisher.data;
  const profile = detail.profile;
  const name = profile?.fullName || detail.user.username;
  const isActive = detail.status === "ACTIVE";

  return (
    <Frame backTo={backTo}>
      <PageHeader
        title={
          <span className={frame.heading}>
            <PersonAvatar name={name} staticId={profile?.avatarStaticId} large />
            {name}
          </span>
        }
        description={`@${detail.user.username}${profile?.email ? ` · ${profile.email}` : ""}`}
        meta={
          <span className={frame.badges}>
            <PublisherStatusBadge status={detail.status} />
            <Badge tone={detail.acceptedCurrentTerms ? "success" : "warning"} dot>
              {detail.acceptedCurrentTerms ? "Current terms accepted" : "Current terms not accepted"}
            </Badge>
          </span>
        }
        actions={
          <>
            <Button
              variant="secondary"
              leftIcon={<FiRefreshCw />}
              onClick={publisher.refetch}
              loading={publisher.loading}
            >
              Refresh
            </Button>
            <Button
              variant={isActive ? "danger" : "primary"}
              leftIcon={isActive ? <FiSlash /> : <FiUserCheck />}
              onClick={() => setDialogOpen(true)}
            >
              {isActive ? "Block" : "Unblock"}
            </Button>
          </>
        }
      />

      {detail.user.status !== "ACTIVE" ? (
        <Alert tone="warning" title={`User account ${detail.user.status.toLowerCase()}`}>
          This person can't sign in, whatever the publisher status says.
        </Alert>
      ) : null}

      {!isActive && detail.blockedReason ? (
        <Alert tone="danger" title={`Blocked ${when(detail.blockedAt)}`}>
          {detail.blockedReason}
        </Alert>
      ) : null}

      <div className={frame.detailLayout}>
        <div className={frame.main}>
          <Card title="Profile">
            {profile ? (
              <dl className={frame.fields}>
                <div>
                  <dt>Full name</dt>
                  <dd>{profile.fullName}</dd>
                </div>
                <div>
                  <dt>Email</dt>
                  <dd>{profile.email ? <a href={`mailto:${profile.email}`}>{profile.email}</a> : "—"}</dd>
                </div>
                <div>
                  <dt>Phone</dt>
                  <dd>{profile.phone ? <a href={`tel:${profile.phone}`}>{profile.phone}</a> : "—"}</dd>
                </div>
                <div>
                  <dt>Birthday</dt>
                  <dd>{profile.birthday ? formatCommerceDate(profile.birthday) : "—"}</dd>
                </div>
                <div>
                  <dt>Gender</dt>
                  <dd>{profile.gender || "—"}</dd>
                </div>
                <div>
                  <dt>Profile created</dt>
                  <dd>{when(profile.createdAt)}</dd>
                </div>
                <div className={frame.wide}>
                  <dt>Address</dt>
                  <dd>{profile.address || "—"}</dd>
                </div>
                <div className={frame.wide}>
                  <dt>Bio</dt>
                  <dd className={frame.prose}>{profile.bio || "—"}</dd>
                </div>
                {links.length ? (
                  <div className={frame.wide}>
                    <dt>Links</dt>
                    <dd className={frame.badges}>
                      {links.map((item) => (
                        <a key={item.label} href={item.href} target="_blank" rel="noreferrer noopener">
                          {item.label}
                        </a>
                      ))}
                    </dd>
                  </div>
                ) : null}
              </dl>
            ) : (
              <p className={frame.muted}>This publisher has no profile.</p>
            )}
          </Card>

          <Card title="Accepted terms">
            {terms.length ? (
              <ol className={frame.timeline}>
                {terms.map((term) => (
                  <li key={`${term.id}-${term.acceptedAt}`}>
                    <span className={frame.stack}>
                      <strong>{term.title}</strong>
                      <span className={frame.sub}>
                        {TERM_TYPE[term.type] ?? term.type} · version {term.version}
                      </span>
                    </span>
                    <time className={frame.sub} dateTime={term.acceptedAt}>
                      {when(term.acceptedAt)}
                    </time>
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState compact title="No terms accepted" description="This publisher has not accepted any terms." />
            )}
          </Card>
        </div>

        <aside className={frame.side}>
          <Card title="Publisher account">
            <dl className={frame.facts}>
              <div>
                <dt>Status</dt>
                <dd>
                  <PublisherStatusBadge status={detail.status} />
                </dd>
              </div>
              <div>
                <dt>Activated</dt>
                <dd>{when(detail.activatedAt)}</dd>
              </div>
              <div>
                <dt>Blocked</dt>
                <dd>{when(detail.blockedAt)}</dd>
              </div>
            </dl>
          </Card>
          <Card title="User account">
            <dl className={frame.facts}>
              <div>
                <dt>Username</dt>
                <dd>@{detail.user.username}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>
                  <AdminUserStatusBadge status={detail.user.status} />
                </dd>
              </div>
              <div>
                <dt>Record</dt>
                <dd>
                  <Link to={`/admin/users/${detail.user.id}`} state={{ from: location.pathname }}>
                    Open user
                  </Link>
                </dd>
              </div>
            </dl>
          </Card>
        </aside>
      </div>

      {dialogOpen ? (
        <PublisherStatusDialog
          publisher={detail}
          onClose={() => setDialogOpen(false)}
          onVerify={publisher.refetch}
          onSuccess={(nextStatus) => {
            setDialogOpen(false);
            toast.success(
              nextStatus === "BLOCKED" ? "Publisher blocked" : "Publisher unblocked",
              nextStatus === "BLOCKED"
                ? "They no longer have the Publisher role."
                : "Their Publisher role is back.",
            );
            publisher.refetch();
          }}
        />
      ) : null}
    </Frame>
  );
}
