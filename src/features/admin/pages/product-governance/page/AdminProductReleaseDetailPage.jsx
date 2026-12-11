import { useState } from "react";
import { FiCheckCircle, FiDownload, FiRefreshCw, FiSlash } from "react-icons/fi";
import { Link, useLocation, useParams } from "react-router-dom";
import { Alert, Button, Card, PageHeader, useToast } from "@/common/components/ui";
import { formatCommerceDate } from "@/features/commerce/model/date";
import BoundedJsonInspector from "../components/BoundedJsonInspector";
import DisableReleaseDialog from "../components/DisableReleaseDialog";
import { ErrorState, LoadingState } from "../components/GovernanceState";
import { ProductFrame } from "../components/ProductFrame";
import SelectCurrentReleaseDialog from "../components/SelectCurrentReleaseDialog";
import StatusBadge from "../components/StatusBadge";
import { useAdminProduct, useAdminProductRelease } from "../hooks/useAdminProductGovernance";
import { canSelectCurrentRelease } from "../model/adminProductContract";
import frame from "../../../components/layout/AdminPage.module.css";
import styles from "./ProductGovernance.module.css";

const formatBytes = (value) => {
  if (value === null) return "—";
  const bytes = BigInt(value);
  const units = ["B", "KB", "MB", "GB", "TB"];
  let unit = 0;
  let divisor = 1n;
  while (unit < units.length - 1 && bytes >= divisor * 1024n) {
    divisor *= 1024n;
    unit += 1;
  }
  if (unit === 0) return `${bytes.toLocaleString("en")} B`;
  const tenths = (bytes * 10n) / divisor;
  return `${tenths / 10n}.${tenths % 10n} ${units[unit]}`;
};

const when = (value) => (value ? formatCommerceDate(value, { withTime: true }) : "—");

export default function AdminProductReleaseDetailPage() {
  const { productId, releaseId } = useParams();
  const location = useLocation();
  const toast = useToast();
  const productState = useAdminProduct(productId);
  const releaseState = useAdminProductRelease(productId, releaseId);
  const currentReleaseState = useAdminProductRelease(productId, productState.data?.currentReleaseId, {
    enabled:
      Boolean(productState.data?.currentReleaseId) &&
      productState.data?.currentReleaseId !== releaseId,
  });
  const [dialog, setDialog] = useState(null);
  const backTo = location.state?.from || `/admin/products/${productId}/releases`;
  const backState = { productListFrom: location.state?.productListFrom };
  const failed = productState.error || releaseState.error;

  if (productState.loading || releaseState.loading || failed) {
    return (
      <ProductFrame backTo={backTo} backState={backState} backLabel="Releases">
        {failed ? (
          <ErrorState
            error={failed}
            onRetry={productState.error ? productState.refetch : releaseState.refetch}
          />
        ) : (
          <LoadingState label="Loading release…" />
        )}
      </ProductFrame>
    );
  }
  const product = productState.data;
  const release = releaseState.data;
  if (!product || !release) return null;

  const selectable = canSelectCurrentRelease(product, release);
  const disableAvailable = release.status === "PUBLISHED";
  const refetchAll = () => {
    productState.refetch();
    releaseState.refetch();
  };
  const mutationSuccess = (message) => {
    setDialog(null);
    toast.success(message);
    refetchAll();
  };

  return (
    <ProductFrame backTo={backTo} backState={backState} backLabel="Releases">
      <PageHeader
        title={`${product.name || "Untitled product"} v${release.version || "?"}`}
        meta={<StatusBadge status={release.status} current={release.isCurrent} />}
        actions={
          <>
            <Button variant="secondary" leftIcon={<FiRefreshCw />} onClick={refetchAll}>
              Refresh
            </Button>
            {release.downloadUrl ? (
              <Button
                variant="secondary"
                leftIcon={<FiDownload />}
                onClick={() => window.open(release.downloadUrl, "_blank", "noopener,noreferrer")}
              >
                Download package
              </Button>
            ) : null}
            {selectable ? (
              <Button leftIcon={<FiCheckCircle />} onClick={() => setDialog("select")}>
                Make current
              </Button>
            ) : null}
            {disableAvailable ? (
              <Button variant="danger" leftIcon={<FiSlash />} onClick={() => setDialog("disable")}>
                Disable
              </Button>
            ) : null}
          </>
        }
      />

      {product.status === "ACTIVE" && !release.isCurrent && release.status === "PUBLISHED" ? (
        <Alert tone="info">
          An active product can only switch release by disabling its current one and picking this
          one as the replacement.
        </Alert>
      ) : null}

      {release.disabledAt || release.disabledReason ? (
        <Alert tone="warning" title={`Disabled ${when(release.disabledAt)}`}>
          {release.disabledReason || "No reason recorded."}
        </Alert>
      ) : null}

      <div className={styles.grid2}>
        <Card title="Release">
          <dl className={frame.facts}>
            <div>
              <dt>Submission</dt>
              <dd>
                <Link to={`/admin/submissions/${release.submissionId}`}>Open review</Link>
              </dd>
            </div>
            <div>
              <dt>Created</dt>
              <dd>{when(release.createdAt)}</dd>
            </div>
            <div>
              <dt>Published</dt>
              <dd>{when(release.publishedAt)}</dd>
            </div>
            <div>
              <dt>Minimum Launcher</dt>
              <dd className={frame.mono}>{release.minimumLauncherVersion || "—"}</dd>
            </div>
            <div>
              <dt>Minimum Runtime</dt>
              <dd className={frame.mono}>{release.minimumRuntimeVersion || "—"}</dd>
            </div>
            {release.buildFailureCode ? (
              <div>
                <dt>Build error</dt>
                <dd className={frame.mono}>{release.buildFailureCode}</dd>
              </div>
            ) : null}
          </dl>
        </Card>

        <Card title="Package">
          <div className={frame.stackLg}>
            <dl className={frame.fields}>
              <div>
                <dt>Size</dt>
                <dd>{formatBytes(release.packageSizeBytes)}</dd>
              </div>
              <div className={frame.wide}>
                <dt>SHA-256</dt>
                <dd className={frame.mono}>{release.packageHash || "—"}</dd>
              </div>
            </dl>
            <div>
              <h3 className={frame.sectionTitle}>Required capabilities</h3>
              {release.requiredCapabilities.length ? (
                <ul className={styles.chips}>
                  {release.requiredCapabilities.map((capability) => (
                    <li key={capability}>{capability}</li>
                  ))}
                </ul>
              ) : (
                <p className={frame.muted}>None.</p>
              )}
            </div>
          </div>
        </Card>
      </div>

      <Card title="Changelog">
        <p className={release.changelog ? frame.prose : frame.muted}>
          {release.changelog || "No changelog."}
        </p>
      </Card>

      <Card title="Input schema">
        <BoundedJsonInspector value={release.inputSchema} />
      </Card>

      {dialog === "select" ? (
        <SelectCurrentReleaseDialog
          product={product}
          release={release}
          currentRelease={currentReleaseState.data}
          onClose={() => setDialog(null)}
          onSuccess={() => mutationSuccess("Current release changed")}
          onVerify={refetchAll}
        />
      ) : null}
      {dialog === "disable" ? (
        <DisableReleaseDialog
          product={product}
          release={release}
          onClose={() => setDialog(null)}
          onSuccess={() => mutationSuccess("Release disabled")}
          onVerify={refetchAll}
        />
      ) : null}
    </ProductFrame>
  );
}
