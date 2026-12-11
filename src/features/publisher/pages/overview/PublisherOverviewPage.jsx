import { Link } from "react-router-dom";
import {
  FiArrowRight,
  FiBox,
  FiDownload,
  FiGitBranch,
  FiLayers,
  FiPackage,
  FiPlus,
  FiTrendingUp,
} from "react-icons/fi";
import {
  Button,
  Card,
  EmptyState,
  PageHeader,
  Skeleton,
  StatCard,
  StatusBadge,
  Stepper,
  Table,
} from "@/common/components/ui";
import { useAuthStore } from "@/features/auth/store/authStore";
import { formatCommerceDate } from "@/features/commerce/model/date";
import { formatBalance } from "@/features/commerce/model/money";
import { publisherProductApi } from "../api/product/api";
import { publisherProjectApi } from "../api/project/api";
import { publisherSubmissionApi } from "../api/submission/api";
import { parseSubmissionPageEnvelope } from "../submissions/model/submissionContract";
import { earningsApi } from "../earnings/api/earningsApi";
import { parseEarningsSummary } from "../earnings/model/earningsContract";
import { useApiResource } from "../earnings/hooks/useApiResource";
import frame from "../PublisherPage.module.css";
import styles from "./PublisherOverviewPage.module.css";

const total = (response) => Number(response?.data?.data?.totalItems) || 0;

/** Counts for each stage of the publishing flow. */
const loadPipeline = async (signal) => {
  const [projects, products, live, inReview, changes, approved] = await Promise.all([
    publisherProjectApi.getProjects({ limit: 1, status: "ACTIVE", signal }),
    publisherProductApi.getProducts({ limit: 1, signal }),
    publisherProductApi.getProducts({ limit: 1, status: "ACTIVE", signal }),
    publisherSubmissionApi.getSubmissions({ limit: 1, status: "READY_FOR_REVIEW", signal }),
    publisherSubmissionApi.getSubmissions({ limit: 1, status: "CHANGES_REQUESTED", signal }),
    publisherSubmissionApi.getSubmissions({ limit: 1, status: "APPROVED", signal }),
  ]);
  return {
    projects: total(projects),
    products: total(products),
    liveProducts: total(live),
    inReview: total(inReview),
    changesRequested: total(changes),
    approved: total(approved),
  };
};

const STAGES = [
  {
    id: "project",
    label: "Build in Studio",
    icon: FiGitBranch,
    to: "/publisher/projects",
    count: (p) => p.projects,
    unit: ["project", "projects"],
    empty: "Design a workflow in A2MaTeX Studio and save it to the cloud.",
  },
  {
    id: "product",
    label: "Create a product",
    icon: FiBox,
    to: "/publisher/products",
    count: (p) => p.products,
    unit: ["product", "products"],
    empty: "Turn a project into a listing with a name, media and prices.",
  },
  {
    id: "submission",
    label: "Submit for review",
    icon: FiLayers,
    to: "/publisher/submissions",
    count: (p) => p.inReview + p.changesRequested + p.approved,
    unit: ["submission", "submissions"],
    empty: "Send a workflow revision for the automatic scan and admin review.",
  },
  {
    id: "release",
    label: "Release",
    icon: FiPackage,
    to: "/publisher/releases",
    count: (p) => p.liveProducts,
    unit: ["live product", "live products"],
    empty: "Approved submissions become an .a2m release customers can run.",
  },
];

const currentStage = (p) => STAGES.find((stage) => stage.count(p) === 0)?.id ?? "release";

function PipelineCard({ pipeline }) {
  const { data, loading, error, refetch } = pipeline;
  return (
    <Card className={styles.pipeline}>
      <div className={styles.cardHead}>
        <div>
          <h2 className={styles.cardTitle}>Publishing flow</h2>
          <p className={styles.cardText}>
            Every tool goes through the same four steps before customers can buy it.
          </p>
        </div>
      </div>
      {error ? (
        <p className={styles.error}>
          {error.message}{" "}
          <button type="button" className={styles.retry} onClick={refetch}>
            Retry
          </button>
        </p>
      ) : null}
      {data ? (
        <Stepper
          label="Publishing flow"
          current={currentStage(data)}
          steps={STAGES.map(({ id, label }) => ({ id, label }))}
          className={styles.stepper}
        />
      ) : null}
      <ul className={styles.stages}>
        {STAGES.map((stage) => {
          const Icon = stage.icon;
          const count = data ? stage.count(data) : 0;
          return (
            <li key={stage.id}>
              <Link to={stage.to} className={styles.stage}>
                <span className={styles.stageIcon} aria-hidden="true">
                  <Icon />
                </span>
                <span className={styles.stageLabel}>{stage.label}</span>
                {loading && !data ? (
                  <Skeleton width="50%" height={22} />
                ) : (
                  <span className={styles.stageCount}>
                    {count}{" "}
                    <span>{count === 1 ? stage.unit[0] : stage.unit[1]}</span>
                  </span>
                )}
                {data && count === 0 ? <span className={styles.stageHint}>{stage.empty}</span> : null}
                {data && stage.id === "submission" && data.changesRequested > 0 ? (
                  <span className={styles.stageAlert}>
                    {data.changesRequested} need{data.changesRequested === 1 ? "s" : ""} changes
                  </span>
                ) : null}
                <FiArrowRight className={styles.stageArrow} aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/** Publisher Hub home: earnings at a glance, where each tool is in the flow, latest submissions. */
export default function PublisherOverviewPage() {
  const user = useAuthStore((s) => s.user);
  const pipeline = useApiResource(loadPipeline, [], {
    errorMessage: "Unable to load your publishing progress.",
  });
  const summary = useApiResource(
    (signal) => earningsApi.getSummary({ signal }).then((r) => parseEarningsSummary(r.data)),
    [],
    { errorMessage: "Unable to load your earnings." },
  );
  const recent = useApiResource(
    (signal) =>
      publisherSubmissionApi
        .getSubmissions({ limit: 5, signal })
        .then((r) => parseSubmissionPageEnvelope(r.data).items),
    [],
    { initialData: [], errorMessage: "Unable to load recent submissions." },
  );
  const s = summary.data;
  const firstName = user?.fullName?.trim().split(/\s+/).at(-1);

  return (
    <div className={frame.page}>
      <div className={frame.inner}>
        <PageHeader
          title={firstName ? `Welcome back, ${firstName}` : "Publisher overview"}
          description="Your tools, their review status and what they have earned."
          actions={
            <>
              <Button to="/studio" variant="secondary" leftIcon={<FiDownload />}>
                Get Studio
              </Button>
              <Button to="/publisher/products/new" leftIcon={<FiPlus />}>
                New product
              </Button>
            </>
          }
        />

        <div className={frame.stats}>
          <StatCard
            label="Withdrawable"
            value={`${formatBalance(user?.earningBalance ?? "0")} VND`}
            hint={
              <Link to="/publisher/earnings" className={styles.more}>
                Withdraw <FiArrowRight aria-hidden="true" />
              </Link>
            }
            icon={<FiTrendingUp />}
          />
          <StatCard
            label="Net earnings"
            value={s ? `${formatBalance(s.netAmount)} VND` : "—"}
            hint={s ? `${s.orderCount} ${s.orderCount === 1 ? "sale" : "sales"}` : summary.error?.message}
            loading={summary.loading}
          />
          <StatCard
            label="Live products"
            value={pipeline.data ? pipeline.data.liveProducts : "—"}
            hint={pipeline.data ? `${pipeline.data.products} in total` : undefined}
            loading={pipeline.loading && !pipeline.data}
          />
          <StatCard
            label="Waiting for review"
            value={pipeline.data ? pipeline.data.inReview : "—"}
            hint={
              pipeline.data?.changesRequested
                ? `${pipeline.data.changesRequested} need changes`
                : "Admin review queue"
            }
            loading={pipeline.loading && !pipeline.data}
          />
        </div>

        <PipelineCard pipeline={pipeline} />

        <section className={styles.section} aria-labelledby="recent-submissions">
          <div className={styles.sectionHead}>
            <h2 id="recent-submissions" className={styles.cardTitle}>
              Recent submissions
            </h2>
            <Link to="/publisher/submissions" className={styles.more}>
              View all <FiArrowRight aria-hidden="true" />
            </Link>
          </div>
          <Table
            caption="Recent submissions"
            loading={recent.loading}
            error={recent.error?.message}
            onRetry={recent.refetch}
            rows={recent.data}
            empty={
              <EmptyState
                icon={<FiLayers />}
                title="No submissions yet"
                description="Create a product, then submit a workflow revision for review."
                action={
                  <Button to="/publisher/submissions/new" size="sm" variant="secondary">
                    New submission
                  </Button>
                }
              />
            }
            columns={[
              {
                key: "product",
                header: "Product",
                render: (row) => (
                  <Link className={styles.link} to={`/publisher/submissions/${row.id}`}>
                    {row.product.name}
                  </Link>
                ),
              },
              { key: "number", header: "#", mono: true, render: (row) => row.number },
              { key: "version", header: "Version", mono: true, render: (row) => row.requestedVersion },
              { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
              {
                key: "createdAt",
                header: "Submitted",
                align: "right",
                render: (row) => formatCommerceDate(row.createdAt),
              },
            ]}
          />
        </section>
      </div>
    </div>
  );
}
