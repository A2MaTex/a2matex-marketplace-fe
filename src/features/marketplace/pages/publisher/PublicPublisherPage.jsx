import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import {
  FiArrowLeft,
  FiCompass,
  FiExternalLink,
  FiGithub,
  FiGlobe,
  FiInstagram,
  FiLinkedin,
  FiTwitter,
} from "react-icons/fi";
import {
  Badge,
  Breadcrumbs,
  Button,
  Card,
  ErrorState,
  Skeleton,
} from "@/common/components/ui";
import { usePublicPublisher } from "../../hooks/usePublicPublisher";
import { buildMarketplaceImageUrl } from "../../utils/marketplaceMedia";
import { safeExternalUrl } from "../../utils/marketplaceLinks";
import styles from "./PublicPublisherPage.module.css";

const SOCIAL_LINKS = [
  { key: "website", label: "Website", icon: FiGlobe },
  { key: "github", label: "GitHub", icon: FiGithub },
  { key: "linkedin", label: "LinkedIn", icon: FiLinkedin },
  { key: "twitter", label: "X / Twitter", icon: FiTwitter },
  { key: "instagram", label: "Instagram", icon: FiInstagram },
];

const initials = (value) =>
  value
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "P";

function PublisherAvatar({ publisher }) {
  const [failedStaticId, setFailedStaticId] = useState(null);
  const failed = failedStaticId === publisher.avatarStaticId;

  if (!publisher.avatarStaticId || failed) {
    return <span aria-hidden="true">{initials(publisher.fullName)}</span>;
  }

  return (
    <img
      src={buildMarketplaceImageUrl(publisher.avatarStaticId, "small")}
      alt=""
      onError={() => setFailedStaticId(publisher.avatarStaticId)}
    />
  );
}

function PublisherState({ title, message, retryable = false, onRetry }) {
  return (
    <div className={styles.statePage}>
      <ErrorState title={title} message={message} onRetry={retryable ? onRetry : undefined} />
      <Button to="/" variant="ghost" leftIcon={<FiArrowLeft />}>
        Back to Marketplace
      </Button>
    </div>
  );
}

export default function PublicPublisherPage() {
  const { username = "" } = useParams();
  const validUsername = username.trim().length > 0 && username.length <= 255;
  const { data: publisher, loading, error, refetch } = usePublicPublisher(
    validUsername ? username : null,
  );

  const links = useMemo(
    () =>
      publisher
        ? SOCIAL_LINKS.map((item) => ({ ...item, href: safeExternalUrl(publisher[item.key]) })).filter(
            (item) => item.href,
          )
        : [],
    [publisher],
  );

  useEffect(() => {
    const previousTitle = document.title;
    if (publisher) document.title = `${publisher.fullName} · A2MaTeX Marketplace`;
    return () => {
      document.title = previousTitle;
    };
  }, [publisher]);

  if (!validUsername) {
    return (
      <PublisherState
        title="Invalid publisher link"
        message="This link does not contain a valid publisher username."
      />
    );
  }

  if (loading && !publisher) {
    return (
      <div className={styles.page} aria-busy="true" aria-label="Loading publisher">
        <div className={styles.container}>
          <Skeleton width={200} height={14} />
          <div className={styles.header}>
            <Skeleton width={96} height={96} radius="50%" />
            <div className={styles.identity}>
              <Skeleton width={260} height={28} />
              <Skeleton width={140} height={16} />
            </div>
          </div>
          <Skeleton height={180} radius={16} />
        </div>
      </div>
    );
  }

  if (error || !publisher) {
    const notFound = error?.status === 404 || error?.code === "Error.PublicPublisherNotFound";
    return (
      <PublisherState
        title={notFound ? "Publisher unavailable" : "Publisher couldn't be loaded"}
        message={error?.message ?? "This publisher is not available."}
        retryable={Boolean(error?.retryable)}
        onRetry={refetch}
      />
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <Breadcrumbs
          items={[{ label: "Marketplace", to: "/" }, { label: `@${publisher.username}` }]}
        />

        <header className={styles.header}>
          <span className={styles.avatar}>
            <PublisherAvatar publisher={publisher} />
          </span>
          <div className={styles.identity}>
            <h1 className={styles.name}>{publisher.fullName}</h1>
            <p className={styles.username}>@{publisher.username}</p>
            <Badge tone="primary">Publisher</Badge>
          </div>
        </header>

        <div className={styles.grid}>
          <Card title="About">
            <p className={publisher.bio ? styles.bio : styles.empty}>
              {publisher.bio || "This publisher hasn't added a bio yet."}
            </p>
          </Card>

          <Card title="Links">
            {links.length ? (
              <ul className={styles.links}>
                {links.map(({ key, label, href, icon: Icon }) => (
                  <li key={key}>
                    <a href={href} target="_blank" rel="noopener noreferrer" className={styles.link}>
                      <Icon aria-hidden="true" />
                      <span>{label}</span>
                      <FiExternalLink aria-hidden="true" className={styles.external} />
                      <span className="visually-hidden"> (opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.empty}>No public links shared.</p>
            )}
          </Card>
        </div>

        <Card className={styles.callout}>
          <div>
            <h2 className={styles.calloutTitle}>Looking for tools?</h2>
            <p className={styles.calloutText}>
              Browse the Marketplace to find published workflows and their latest releases.
            </p>
          </div>
          <Button to="/" leftIcon={<FiCompass />}>
            Browse Marketplace
          </Button>
        </Card>
      </div>
    </div>
  );
}
