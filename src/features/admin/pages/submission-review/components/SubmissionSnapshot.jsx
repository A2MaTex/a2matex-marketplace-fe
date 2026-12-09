import { Card } from "@/common/components/ui";
import SafeProductContent from "@/features/marketplace/components/SafeProductContent";
import StaticImage from "@/features/publisher/pages/components/StaticImage";
import frame from "../../../components/layout/AdminPage.module.css";
import styles from "../page/SubmissionReview.module.css";

const MediaGallery = ({ media }) => {
  if (!media.length) return <p className={frame.muted}>No images were submitted.</p>;
  return (
    <div className={styles.media}>
      {[...media]
        .sort((left, right) => left.sortOrder - right.sortOrder)
        .map((asset) => (
          <figure key={asset.id}>
            <StaticImage
              staticId={asset.staticId}
              variant={asset.type === "ICON" ? "small" : "medium"}
              alt={asset.altText ?? ""}
              className={styles.mediaImage}
            />
            <figcaption>
              <strong>{asset.type === "ICON" ? "Icon" : "Screenshot"}</strong>
              {asset.altText ? ` · ${asset.altText}` : " · no alt text"}
            </figcaption>
          </figure>
        ))}
    </div>
  );
};

/** What the publisher submitted: listing, release request and notes for the reviewer. */
export default function SubmissionSnapshot({ submission }) {
  const snapshot = submission.productSnapshot;
  const release = submission.releaseRequest;
  const context = submission.reviewContext;
  return (
    <>
      <Card title="Listing" description="The product page exactly as submitted.">
        <div className={frame.stackLg}>
          <dl className={frame.fields}>
            <div>
              <dt>Name</dt>
              <dd>{snapshot.name}</dd>
            </div>
            <div>
              <dt>Slug</dt>
              <dd className={frame.mono}>{snapshot.slug}</dd>
            </div>
            <div className={frame.wide}>
              <dt>Short description</dt>
              <dd>{snapshot.shortDescription}</dd>
            </div>
          </dl>
          <div>
            <h3 className={frame.sectionTitle}>Description</h3>
            <SafeProductContent value={snapshot.description} className={styles.rich} />
          </div>
          <div>
            <h3 className={frame.sectionTitle}>How to use</h3>
            {snapshot.usageInstructions ? (
              <SafeProductContent value={snapshot.usageInstructions} className={styles.rich} />
            ) : (
              <p className={frame.muted}>Not provided.</p>
            )}
          </div>
          <div>
            <h3 className={frame.sectionTitle}>Images ({snapshot.media.length})</h3>
            <MediaGallery media={snapshot.media} />
          </div>
        </div>
      </Card>

      <Card title="Release" description="The version the publisher asked to build.">
        <div className={frame.stackLg}>
          <dl className={frame.fields}>
            <div>
              <dt>Version</dt>
              <dd className={frame.mono}>v{release.version}</dd>
            </div>
            <div>
              <dt>Minimum Launcher</dt>
              <dd className={frame.mono}>{release.minimumLauncherVersion}</dd>
            </div>
            <div>
              <dt>Minimum Runtime</dt>
              <dd className={frame.mono}>{release.minimumRuntimeVersion}</dd>
            </div>
          </dl>
          <div>
            <h3 className={frame.sectionTitle}>Changelog</h3>
            <p className={frame.prose}>{release.changelog}</p>
          </div>
        </div>
      </Card>

      <Card title="Notes for the reviewer" description="Written by the publisher.">
        <div className={frame.stackLg}>
          <div>
            <h3 className={frame.sectionTitle}>Purpose</h3>
            <p className={frame.prose}>{context.purpose}</p>
          </div>
          <div>
            <h3 className={frame.sectionTitle}>How to test</h3>
            <p className={frame.prose}>{context.testInstructions}</p>
          </div>
          <div>
            <h3 className={frame.sectionTitle}>Known limitations</h3>
            {context.knownLimitations.length ? (
              <ul className={styles.list}>
                {context.knownLimitations.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : (
              <p className={frame.muted}>None declared.</p>
            )}
          </div>
        </div>
      </Card>
    </>
  );
}
