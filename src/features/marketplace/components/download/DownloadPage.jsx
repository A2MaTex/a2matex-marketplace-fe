import { Link } from "react-router-dom";
import { FiArrowRight, FiCheck, FiDownload, FiRefreshCw } from "react-icons/fi";
import { Alert, Button, Card, Skeleton } from "@/common/components/ui";
import styles from "./DownloadPage.module.css";

const formatDate = (value) => {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "long", year: "numeric" }).format(date);
};

/** Download button / status for the current release. */
function ReleaseAction({ release, unavailableMessage, downloadLabel }) {
  if (release.status === "loading") {
    return (
      <div className={styles.releaseLoading} aria-busy="true">
        <Skeleton width={220} height={48} radius={10} />
        <Skeleton width={160} height={14} />
      </div>
    );
  }
  if (release.status === "unavailable") {
    return <Alert tone="info" title="Not available yet">{unavailableMessage}</Alert>;
  }
  if (release.status === "error") {
    return (
      <Alert
        tone="danger"
        title="We couldn't check the latest version"
        action={
          <Button size="sm" variant="secondary" leftIcon={<FiRefreshCw />} onClick={release.reload}>
            Try again
          </Button>
        }
      />
    );
  }

  const date = formatDate(release.release.publishedAt);
  return (
    <div className={styles.releaseReady}>
      <Button
        size="lg"
        leftIcon={<FiDownload />}
        loading={release.downloadStatus === "loading"}
        onClick={release.download}
      >
        {release.downloadStatus === "error" ? "Retry download" : downloadLabel}
      </Button>
      <p className={styles.releaseMeta}>
        Version <span className={styles.mono}>{release.release.version}</span>
        {date && <> · Released {date}</>}
      </p>
      {release.downloadStatus === "error" && (
        <p className={styles.downloadError} role="alert">
          The download couldn't start. Please try again.
        </p>
      )}
    </div>
  );
}

/**
 * Shared layout for the Launcher and Studio download pages.
 * features: [{ icon, title, text }], steps: [{ title, text }],
 * requirements: [{ label, value }], crossLink: { text, to, label }
 */
export default function DownloadPage({
  eyebrow,
  title,
  lead,
  media,
  release,
  downloadLabel,
  unavailableMessage,
  platformNote,
  features,
  stepsTitle,
  steps,
  requirements,
  crossLink,
}) {
  const releaseNotes = release.status === "ready" ? release.release.releaseNotes?.trim() : "";

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>{eyebrow}</p>
            <h1 className={styles.title}>{title}</h1>
            <p className={styles.lead}>{lead}</p>
            <ReleaseAction
              release={release}
              downloadLabel={downloadLabel}
              unavailableMessage={unavailableMessage}
            />
            {platformNote && <p className={styles.platformNote}>{platformNote}</p>}
          </div>
          {media && <div className={styles.media}>{media}</div>}
        </div>
      </section>

      <section className={styles.section} aria-labelledby="features-title">
        <h2 id="features-title" className={styles.sectionTitle}>
          What you get
        </h2>
        <div className={styles.features}>
          {features.map(({ icon: Icon, title: featureTitle, text }) => (
            <Card key={featureTitle} padding="md">
              <span className={styles.featureIcon} aria-hidden="true">
                <Icon />
              </span>
              <h3 className={styles.featureTitle}>{featureTitle}</h3>
              <p className={styles.featureText}>{text}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.twoCol}>
          <div>
            <h2 className={styles.sectionTitle}>{stepsTitle}</h2>
            <ol className={styles.steps}>
              {steps.map((step, index) => (
                <li key={step.title} className={styles.step}>
                  <span className={styles.stepNumber} aria-hidden="true">
                    {index + 1}
                  </span>
                  <div>
                    <h3 className={styles.stepTitle}>{step.title}</h3>
                    <p className={styles.stepText}>{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className={styles.side}>
            <Card title="System requirements">
              <dl className={styles.requirements}>
                {requirements.map((item) => (
                  <div key={item.label}>
                    <dt>{item.label}</dt>
                    <dd>{item.value}</dd>
                  </div>
                ))}
              </dl>
            </Card>

            {releaseNotes && (
              <Card title={`What's new in ${release.release.version}`}>
                <p className={styles.releaseNotes}>{releaseNotes}</p>
              </Card>
            )}

            {crossLink && (
              <Card padding="md" className={styles.crossLink}>
                <FiCheck aria-hidden="true" className={styles.crossIcon} />
                <p>{crossLink.text}</p>
                <Link to={crossLink.to} className={styles.crossAnchor}>
                  {crossLink.label} <FiArrowRight aria-hidden="true" />
                </Link>
              </Card>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
