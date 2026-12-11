import { useMemo, useState } from "react";
import { FiArrowLeft, FiRefreshCw, FiUserCheck, FiUserX } from "react-icons/fi";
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
  StatusBadge,
  useToast,
} from "@/common/components/ui";
import { formatCommerceDate } from "@/features/commerce/model/date";
import { safeExternalUrl } from "@/features/marketplace/utils/marketplaceLinks";
import PersonAvatar from "../../../components/PersonAvatar";
import { useAdminUserDetail } from "../hooks/useAdminUserDetail";
import { isProtectedAdmin } from "../model/adminUserModel";
import AdminUserStatusBadge from "../components/AdminUserStatusBadge";
import UserStatusDialog from "../components/UserStatusDialog";
import frame from "../../../components/layout/AdminPage.module.css";

const when = (value) => (value ? formatCommerceDate(value, { withTime: true }) : "—");

const PROFILE_LINKS = [
  ["Website", "website"],
  ["GitHub", "github"],
  ["LinkedIn", "linkedin"],
  ["X", "twitter"],
  ["Instagram", "instagram"],
];

const ROLE_LABEL = { CUSTOMER: "Customer", PUBLISHER: "Publisher", ADMIN: "Admin" };

const historyEvent = (entry) => {
  const event = entry && typeof entry === "object" && !Array.isArray(entry) ? entry : {};
  const text = (key) => (typeof event[key] === "string" ? event[key] : null);
  return {
    status: text("status"),
    reason: text("reason"),
    updatedAt: text("updatedAt"),
    updatedById: text("updatedById"),
  };
};

const Frame = ({ backTo, children }) => (
  <div className={frame.page}>
    <div className={frame.inner}>
      <Link className={frame.back} to={backTo}>
        <FiArrowLeft aria-hidden="true" /> Users
      </Link>
      {children}
    </div>
  </div>
);

export default function UserDetail() {
  const { userId } = useParams();
  const location = useLocation();
  const toast = useToast();
  const user = useAdminUserDetail(userId);
  const [dialogOpen, setDialogOpen] = useState(false);
  const backTo =
    typeof location.state?.from === "string" && location.state.from.startsWith("/admin/users")
      ? location.state.from
      : "/admin/users";

  const links = useMemo(
    () =>
      user.data?.profile
        ? PROFILE_LINKS.map(([label, key]) => ({
            label,
            href: safeExternalUrl(user.data.profile[key]),
          })).filter((item) => item.href)
        : [],
    [user.data],
  );

  if (user.loading && !user.data) {
    return (
      <Frame backTo={backTo}>
        <Skeleton height={56} />
        <Skeleton height={220} />
      </Frame>
    );
  }

  if (user.error) {
    return (
      <Frame backTo={backTo}>
        <ErrorState
          title={
            user.error.status === 404
              ? "User not found"
              : user.error.status === 403
                ? "Permission required"
                : "Unable to load user"
          }
          message={user.error.message}
          onRetry={user.error.retryable ? user.refetch : undefined}
        />
      </Frame>
    );
  }

  const detail = user.data;
  const { identity, profile, publisher } = detail;
  const name = profile?.fullName || identity.username;
  const protectedAdmin = isProtectedAdmin(detail.roles);
  const canChangeStatus = !protectedAdmin && ["ACTIVE", "BANNED"].includes(identity.status);
  const history = [...detail.auditHistory].reverse().map(historyEvent);

  return (
    <Frame backTo={backTo}>
      <PageHeader
        title={
          <span className={frame.heading}>
            <PersonAvatar name={name} staticId={profile?.avatarStaticId} large />
            {name}
          </span>
        }
        description={`@${identity.username} · ${identity.email}`}
        meta={
          <span className={frame.badges}>
            <AdminUserStatusBadge status={identity.status} />
            {detail.roles.map((role) => (
              <Badge key={role.id} tone={role.name === "ADMIN" ? "info" : "neutral"}>
                {ROLE_LABEL[role.name] ?? role.name}
              </Badge>
            ))}
          </span>
        }
        actions={
          <>
            <Button variant="secondary" leftIcon={<FiRefreshCw />} onClick={user.refetch} loading={user.loading}>
              Refresh
            </Button>
            {canChangeStatus ? (
              <Button
                variant={identity.status === "ACTIVE" ? "danger" : "primary"}
                leftIcon={identity.status === "ACTIVE" ? <FiUserX /> : <FiUserCheck />}
                onClick={() => setDialogOpen(true)}
              >
                {identity.status === "ACTIVE" ? "Ban" : "Unban"}
              </Button>
            ) : null}
          </>
        }
      />

      {protectedAdmin ? (
        <Alert tone="info" title="Admin account">
          Admin accounts can't be banned here.
        </Alert>
      ) : identity.status === "INACTIVE" ? (
        <Alert tone="info">This account is inactive and can't be activated from here yet.</Alert>
      ) : null}

      <div className={frame.detailLayout}>
        <div className={frame.main}>
          <Card title="Profile">
            {profile ? (
              <dl className={frame.fields}>
                <div>
                  <dt>Full name</dt>
                  <dd>{profile.fullName || "—"}</dd>
                </div>
                <div>
                  <dt>Contact email</dt>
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
              <p className={frame.muted}>No profile yet.</p>
            )}
          </Card>

          <Card title="Account history" description="Bans and unbans of this account.">
            {history.length ? (
              <ol className={frame.timeline}>
                {history.map((event, index) => (
                  <li key={`${event.updatedAt ?? "event"}-${index}`}>
                    <span className={frame.stack}>
                      <strong>
                        {event.status === "BANNED"
                          ? "Banned"
                          : event.status === "ACTIVE"
                            ? "Unbanned"
                            : "Status changed"}
                      </strong>
                      <span className={frame.sub}>{event.reason || "No reason given."}</span>
                    </span>
                    <time className={frame.sub} dateTime={event.updatedAt ?? undefined}>
                      {when(event.updatedAt)}
                    </time>
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState compact title="No changes" description="This account has never been banned." />
            )}
          </Card>
        </div>

        <aside className={frame.side}>
          <Card title="Account">
            <dl className={frame.facts}>
              <div>
                <dt>Username</dt>
                <dd>@{identity.username}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{identity.email}</dd>
              </div>
              <div>
                <dt>Joined</dt>
                <dd>{when(identity.createdAt)}</dd>
              </div>
              <div>
                <dt>Updated</dt>
                <dd>{when(identity.updatedAt)}</dd>
              </div>
            </dl>
          </Card>

          <Card title="Publisher account">
            {publisher ? (
              <dl className={frame.facts}>
                <div>
                  <dt>Status</dt>
                  <dd>
                    <StatusBadge status={publisher.status} />
                  </dd>
                </div>
                <div>
                  <dt>Activated</dt>
                  <dd>{when(publisher.activatedAt)}</dd>
                </div>
                {publisher.blockedAt ? (
                  <div>
                    <dt>Blocked</dt>
                    <dd>{when(publisher.blockedAt)}</dd>
                  </div>
                ) : null}
                {publisher.blockedReason ? (
                  <div>
                    <dt>Reason</dt>
                    <dd>{publisher.blockedReason}</dd>
                  </div>
                ) : null}
              </dl>
            ) : (
              <p className={frame.muted}>Not a publisher.</p>
            )}
          </Card>

          {detail.entitlements ? (
            <Card title="Entitlements">
              <dl className={frame.facts}>
                {Object.entries(detail.entitlements).map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{String(value)}</dd>
                  </div>
                ))}
              </dl>
            </Card>
          ) : null}
        </aside>
      </div>

      {dialogOpen ? (
        <UserStatusDialog
          user={detail}
          onClose={() => setDialogOpen(false)}
          onConflict={user.refetch}
          onSuccess={(nextStatus) => {
            setDialogOpen(false);
            toast.success(
              nextStatus === "BANNED" ? "User banned" : "User unbanned",
              nextStatus === "BANNED"
                ? "They were signed out everywhere."
                : "They need to sign in again.",
            );
            user.refetch();
          }}
        />
      ) : null}
    </Frame>
  );
}
