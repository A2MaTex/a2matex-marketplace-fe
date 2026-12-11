import { useEffect, useMemo, useRef, useState } from "react";
import DOMPurify from "dompurify";
import { Link } from "react-router-dom";
import { getApiErrorMessage } from "@/lib/errorMessageHandler";
import { FiBookOpen, FiCalendar, FiShield } from "react-icons/fi";
import {
  Badge,
  Breadcrumbs,
  EmptyState,
  ErrorState,
  Skeleton,
} from "@/common/components/ui";
import prose from "@/styles/prose.module.css";
import { termApi } from "../termApi";
import styles from "./LegalDocumentPage.module.css";

const DEFAULT_ERROR_MESSAGE =
  "We couldn't load this document. Please try again in a moment.";

const PAGE_VARIANTS = {
  terms: {
    icon: FiBookOpen,
    description:
      "The shared ground rules that keep A2MaTeX useful, transparent, and safe for everyone who creates, buys, and builds here.",
    relatedPath: "/privacy",
    relatedLabel: "Privacy Policy",
  },
  privacy: {
    icon: FiShield,
    description:
      "A straightforward look at what we collect, why we use it, and the choices you have when you use A2MaTeX.",
    relatedPath: "/terms",
    relatedLabel: "Terms of Service",
  },
};

function formatPublishedDate(value) {
  if (!value) return null;

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

function createHeadingId(value, index, usedIds) {
  const base =
    value
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || `section-${index + 1}`;

  let id = base;
  let suffix = 2;

  while (usedIds.has(id)) {
    id = `${base}-${suffix}`;
    suffix += 1;
  }

  usedIds.add(id);
  return id;
}

function prepareDocumentContent(content) {
  const sanitized = DOMPurify.sanitize(content ?? "", {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ["form", "iframe", "object", "embed", "style"],
    FORBID_ATTR: ["style"],
  });

  if (!sanitized) {
    return { html: "", sections: [] };
  }

  const parsed = new DOMParser().parseFromString(sanitized, "text/html");
  const usedIds = new Set();
  const sections = Array.from(parsed.body.querySelectorAll("h2, h3")).map(
    (heading, index) => {
      const label = heading.textContent?.trim() || `Section ${index + 1}`;
      const id = createHeadingId(label, index, usedIds);
      heading.id = id;

      return {
        id,
        label,
        level: heading.tagName.toLowerCase(),
      };
    },
  );

  return {
    html: parsed.body.innerHTML,
    sections,
  };
}

async function getCurrentDocument(type, signal) {
  const response = await termApi.getCurrentTerms(type, { signal });
  const currentDocument = response?.data?.data ?? response?.data;

  if (!currentDocument || typeof currentDocument !== "object") {
    throw new Error("The API returned an invalid legal document.");
  }

  return currentDocument;
}

function getRequestErrorMessage(requestError) {
  return getApiErrorMessage(requestError, DEFAULT_ERROR_MESSAGE);
}

export default function LegalDocumentPage({
  type,
  fallbackTitle,
  variant = "terms",
}) {
  const [document, setDocument] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeSection, setActiveSection] = useState("");
  const contentRef = useRef(null);
  const pageVariant = PAGE_VARIANTS[variant] ?? PAGE_VARIANTS.terms;
  const VariantIcon = pageVariant.icon;

  const retry = async () => {
    setLoading(true);
    setError("");

    try {
      setDocument(await getCurrentDocument(type));
    } catch (requestError) {
      setDocument(null);
      setError(getRequestErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();

    getCurrentDocument(type, controller.signal)
      .then((currentDocument) => {
        if (!controller.signal.aborted) setDocument(currentDocument);
      })
      .catch((requestError) => {
        if (requestError?.code === "ERR_CANCELED") return;

        setDocument(null);
        setError(getRequestErrorMessage(requestError));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [type]);

  useEffect(() => {
    const previousTitle = window.document.title;
    window.document.title = `${fallbackTitle} | A2MaTeX`;

    return () => {
      window.document.title = previousTitle;
    };
  }, [fallbackTitle]);

  const preparedContent = useMemo(
    () => prepareDocumentContent(document?.content),
    [document?.content],
  );

  useEffect(() => {
    const headings = Array.from(
      contentRef.current?.querySelectorAll("h2[id], h3[id]") ?? [],
    );

    if (!headings.length) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleHeading = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];

        if (visibleHeading) setActiveSection(visibleHeading.target.id);
      },
      { rootMargin: "-96px 0px -68% 0px", threshold: 0 },
    );

    headings.forEach((heading) => observer.observe(heading));
    return () => observer.disconnect();
  }, [preparedContent.html]);

  const publishedDate = formatPublishedDate(document?.publishedAt);
  const title = document?.title || fallbackTitle;
  const displayedActiveSection = preparedContent.sections.some(
    (section) => section.id === activeSection,
  )
    ? activeSection
    : preparedContent.sections[0]?.id;

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <Breadcrumbs items={[{ label: "Marketplace", to: "/" }, { label: title }]} />

        <header className={styles.header}>
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.intro}>{pageVariant.description}</p>
          {!loading && !error && (document?.version || publishedDate) && (
            <div className={styles.meta} aria-label="Document information">
              {document?.version && (
                <Badge tone="neutral">Version {document.version}</Badge>
              )}
              {publishedDate && (
                <span className={styles.metaItem}>
                  <FiCalendar aria-hidden="true" /> Effective {publishedDate}
                </span>
              )}
            </div>
          )}
        </header>

        <div className={styles.layout}>
          <aside className={styles.sidebar} aria-label="Document navigation">
            <p className={styles.tocHeading}>On this page</p>
            {loading ? (
              <div className={styles.tocSkeleton} aria-hidden="true">
                <Skeleton width="80%" height={12} />
                <Skeleton width="60%" height={12} />
                <Skeleton width="70%" height={12} />
              </div>
            ) : preparedContent.sections.length ? (
              <nav aria-label="Table of contents">
                <ul className={styles.toc}>
                  {preparedContent.sections.map((section) => (
                    <li key={section.id}>
                      <a
                        href={`#${section.id}`}
                        aria-current={displayedActiveSection === section.id ? "location" : undefined}
                        className={[
                          styles.tocLink,
                          section.level === "h3" ? styles.tocNested : "",
                          displayedActiveSection === section.id ? styles.tocActive : "",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                      >
                        {section.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            ) : (
              <p className={styles.tocEmpty}>This document has no sections.</p>
            )}
            <p className={styles.related}>
              Also read: <Link to={pageVariant.relatedPath}>{pageVariant.relatedLabel}</Link>
            </p>
          </aside>

          <article className={styles.article} aria-live="polite" aria-busy={loading || undefined}>
            {loading ? (
              <div className={styles.contentSkeleton} role="status" aria-label="Loading document">
                <Skeleton width="45%" height={24} />
                <Skeleton />
                <Skeleton />
                <Skeleton width="85%" />
                <Skeleton width="40%" height={20} />
                <Skeleton />
                <Skeleton width="75%" />
              </div>
            ) : error ? (
              <ErrorState title="Document unavailable" message={error} onRetry={retry} />
            ) : preparedContent.html ? (
              <div
                ref={contentRef}
                className={`${prose.prose} ${styles.content}`}
                dangerouslySetInnerHTML={{ __html: preparedContent.html }}
              />
            ) : (
              <EmptyState
                icon={<VariantIcon />}
                title="Nothing published yet"
                description="This document doesn't have any published content yet."
              />
            )}
          </article>
        </div>
      </div>
    </div>
  );
}
