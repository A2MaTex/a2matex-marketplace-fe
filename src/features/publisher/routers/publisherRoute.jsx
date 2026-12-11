import { Navigate } from "react-router-dom";
import RequireRole from "@/features/auth/components/RequireRole";
import ReceivedReportsPage from "@/features/reports/ReceivedReportsPage";
import ROLE from "@/constants/roles";
import PublisherHubLayout from "../components/PublisherHubLayout/PublisherHubLayout";
import ProjectsDraftsPage from "../pages/projects/ProjectsDraftsPage";
import CreateProductPage from "../pages/products/CreateProductPage";
import ProductsOffersPage from "../pages/products/ProductsOffersPage";
import EarningsPage from "../pages/earnings/EarningsPage";
import PublisherOverviewPage from "../pages/overview/PublisherOverviewPage";
import ProductReleasesPage from "../pages/releases/ProductReleasesPage";
import CreateSubmissionPage from "../pages/submissions/CreateSubmissionPage";
import SubmissionsPage from "../pages/submissions/SubmissionsPage";
import WorkflowWorkspaceRoute from "../pages/workflow/WorkflowWorkspaceRoute";

export default function publisherRoutes() {
  return [
    {
      label: "Publisher Hub",
      path: "/publisher",
      element: <PublisherHubLayout />,
      children: [
        {
          index: true,
          element: <Navigate to="overview" replace />,
        },
        {
          path: "overview",
          element: <PublisherOverviewPage />,
        },
        {
          path: "projects",
          element: <ProjectsDraftsPage />,
        },
        {
          path: "projects/:projectId",
          element: <Navigate to="draft" replace />,
        },
        {
          path: "projects/:projectId/draft",
          element: <ProjectsDraftsPage />,
        },
        {
          path: "projects/:projectId/draft/workflows/:workflowKey",
          element: <WorkflowWorkspaceRoute />,
        },
        {
          path: "products",
          element: <ProductsOffersPage />,
        },
        {
          path: "products/new",
          element: <CreateProductPage />,
        },
        {
          path: "products/create",
          element: <CreateProductPage />,
        },
        {
          path: "products/:productId",
          element: <ProductsOffersPage />,
        },
        {
          path: "submissions",
          element: <SubmissionsPage />,
        },
        {
          path: "reports",
          element: <RequireRole role={ROLE.PUBLISHER} accessLabel="Publisher" />,
          children: [{ index: true, element: <ReceivedReportsPage inbox="publisher" /> }],
        },
        {
          path: "submissions/new",
          element: <CreateSubmissionPage />,
        },
        {
          path: "submissions/:submissionId",
          element: <SubmissionsPage />,
        },
        {
          path: "releases",
          element: <ProductReleasesPage />,
        },
        {
          path: "releases/:productId",
          element: <ProductReleasesPage />,
        },
        {
          path: "releases/:productId/:releaseId",
          element: <ProductReleasesPage />,
        },
        {
          path: "earnings",
          element: <EarningsPage />,
        },
        // Old sidebar links.
        { path: "payment", element: <Navigate to="/publisher/earnings" replace /> },
        { path: "statistics", element: <Navigate to="/publisher/overview" replace /> },
      ],
    },
  ];
}
