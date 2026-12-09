import { Button, Drawer } from "@/common/components/ui";
import { formatCommerceDate } from "@/features/commerce/model/date";
import { auditEntryMeta, formatAuditEvidence } from "../model/safeAuditEvidence";
import AdminEntitlementStatus from "./AdminEntitlementStatus";
import frame from "../../../components/layout/AdminPage.module.css";
import styles from "../EntitlementManagementPage.module.css";

const when = (value) => (value ? formatCommerceDate(value, { withTime: true }) : "—");

const referenceName = (reference, kind) => {
  if (reference?.status === "loading") return "…";
  return reference?.name || `Unknown ${kind}`;
};

const SOURCE = { ORDER: "Purchase", ADMIN: "Granted by an admin" };

function Section({ title, children }) {
  return (
    <section className={styles.section}>
      <h3 className={frame.sectionTitle}>{title}</h3>
      {children}
    </section>
  );
}

export default function EntitlementDetailDrawer({
  entitlement,
  customerReference,
  productReference,
  onClose,
  onRevoke,
}) {
  const statusDiffers = entitlement.storedStatus !== entitlement.status;
  return (
    <Drawer
      open
      onClose={onClose}
      width={560}
      title={`${referenceName(productReference, "product")}`}
      description={`for ${referenceName(customerReference, "customer")}${customerReference?.secondary ? ` (${customerReference.secondary})` : ""}`}
      footer={
        entitlement.storedStatus !== "REVOKED" ? (
          <Button variant="danger" onClick={onRevoke}>
            Revoke access
          </Button>
        ) : null
      }
    >
      <div className={frame.stackLg}>
        <Section title="Access">
          <dl className={frame.facts}>
            <div>
              <dt>Status</dt>
              <dd>
                <AdminEntitlementStatus status={entitlement.status} />
              </dd>
            </div>
            {statusDiffers ? (
              <div>
                <dt>Saved status</dt>
                <dd>
                  <AdminEntitlementStatus status={entitlement.storedStatus} />
                </dd>
              </div>
            ) : null}
            <div>
              <dt>Starts</dt>
              <dd>{when(entitlement.startsAt)}</dd>
            </div>
            <div>
              <dt>Expires</dt>
              <dd>{entitlement.expiresAt ? when(entitlement.expiresAt) : "Never"}</dd>
            </div>
            <div>
              <dt>Source</dt>
              <dd>{SOURCE[entitlement.grantSource] ?? entitlement.grantSource}</dd>
            </div>
          </dl>
          {statusDiffers ? (
            <p className={frame.sub}>
              The status is worked out when it is read (for example, it has expired), so it can
              differ from the saved value.
            </p>
          ) : null}
        </Section>

        <Section title="Purchase">
          <dl className={frame.facts}>
            <div>
              <dt>Last order</dt>
              <dd className={frame.mono}>{entitlement.latestOrderId ?? "—"}</dd>
            </div>
            <div>
              <dt>Last offer</dt>
              <dd className={frame.mono}>{entitlement.latestProductOfferId ?? "—"}</dd>
            </div>
            <div>
              <dt>One-time purchase</dt>
              <dd>{when(entitlement.oneTimePurchasedAt)}</dd>
            </div>
          </dl>
        </Section>

        {entitlement.revokedAt ? (
          <Section title="Revoked">
            <dl className={frame.facts}>
              <div>
                <dt>When</dt>
                <dd>{when(entitlement.revokedAt)}</dd>
              </div>
              <div>
                <dt>By</dt>
                <dd className={frame.mono}>{entitlement.revokedById ?? "—"}</dd>
              </div>
              <div>
                <dt>Reason</dt>
                <dd>{entitlement.revokedReason ?? "—"}</dd>
              </div>
            </dl>
          </Section>
        ) : null}

        <Section title={`History (${entitlement.auditHistory.length})`}>
          {entitlement.auditHistory.length === 0 ? (
            <p className={frame.muted}>No changes recorded.</p>
          ) : (
            <ol className={frame.timeline}>
              {entitlement.auditHistory.map((entry, index) => {
                const meta = auditEntryMeta(entry);
                return (
                  <li key={`${entry.actedAt}-${entry.action}-${index}`} className={styles.event}>
                    <span className={frame.stack}>
                      <strong>{String(meta.title)}</strong>
                      <span className={frame.sub}>{meta.reason}</span>
                      <span className={frame.sub}>
                        By <span className={frame.mono}>{meta.actor}</span> · {when(meta.timestamp)}
                      </span>
                      {meta.before !== null || meta.after !== null ? (
                        <details className={styles.evidence}>
                          <summary>Before / after</summary>
                          {meta.before !== null ? (
                            <pre className={frame.pre}>{formatAuditEvidence(meta.before)}</pre>
                          ) : null}
                          {meta.after !== null ? (
                            <pre className={frame.pre}>{formatAuditEvidence(meta.after)}</pre>
                          ) : null}
                        </details>
                      ) : null}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
        </Section>

        <p className={frame.sub}>
          ID <span className={frame.mono}>{entitlement.id}</span>
        </p>
      </div>
    </Drawer>
  );
}
