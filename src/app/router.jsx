import { Suspense, lazy } from "react";
import { createBrowserRouter } from "react-router-dom";
import ThemeRoot from "@/common/theme/ThemeRoot";
import LoginPage from "@features/auth/pages/LoginPage";
import RegisterPage from "@features/auth/pages/RegisterPage";
import LauncherPage from "@/features/marketplace/pages/launcher/LauncherPage";
import Marketplace from "@/features/marketplace/pages/home/Marketplace";
import ProductDetailPage from "@/features/marketplace/pages/product-detail/ProductDetailPage";
import PublicPublisherPage from "@/features/marketplace/pages/publisher/PublicPublisherPage";
import StudioPage from "@/features/marketplace/pages/studio/StudioLandingPage";
import ProfilePage from "@features/profile/pages/ProfilePage";
import ForgotPasswordPage from "@/features/auth/pages/ForgotPasswordPage";
import adminRoutes from "@/features/admin/routers/adminRoute";
import AppLayout from "@/common/components/layout/AppLayout";
import AdminLayout from "@/features/admin/components/layout/AdminLayout";
import publisherRoutes from "@/features/publisher/routers/publisherRoute";
import LegalDocumentPage from "@/features/term/pages/LegalDocumentPage";
import TERM_TYPE from "@/constants/term";
import SocialLoginCallbackPage from "@/features/auth/pages/SocialLoginCallbackPage";
import RequireAuth from "@/features/auth/components/RequireAuth";
import MyProductsPage from "@/features/commerce/pages/MyProductsPage";
import OrdersPage from "@/features/commerce/pages/OrdersPage";
import OrderDetailPage from "@/features/commerce/pages/OrderDetailPage";
import WalletPage from "@/features/commerce/pages/WalletPage";
import CustomerReportsPage, { CreateSystemReportPage, CustomerReportsLayout } from "@/features/reports/CustomerReportsPage";
import RequireRole from "@/features/auth/components/RequireRole";
import ROLE from "@/constants/roles";
import { NotFoundPage, RouteErrorPage } from "@/features/system/pages/StatusPage";

const routes = [
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/register",
    element: <RegisterPage />,
  },
  {
    path: "/auth/forgot-password",
    element: <ForgotPasswordPage />,
  },
  {
    path: "/auth/google/callback",
    element: <SocialLoginCallbackPage provider="google" />,
  },
  {
    path: "/auth/github/callback",
    element: <SocialLoginCallbackPage provider="github" />,
  },
  {
    // AppLayout mount một lần duy nhất, không bị destroy khi navigate
    element: <AppLayout />,
    children: [
      {
        path: "/",
        element: <Marketplace />,
      },

      {
        path: "/products/:productId",
        element: <ProductDetailPage />,
      },
      {
        path: "/publishers/:username",
        element: <PublicPublisherPage />,
      },
      {
        path: "/launcher",
        element: <LauncherPage />,
      },
      {
        path: "/profile",
        element: <ProfilePage />,
      },
      {
        element: <RequireAuth />,
        children: [
          {
            path: "/my-products",
            element: <MyProductsPage />,
          },
          {
            path: "/orders",
            element: <OrdersPage />,
          },
          {
            path: "/orders/:orderId",
            element: <OrderDetailPage />,
          },
          {
            path: "/wallet",
            element: <WalletPage />,
          },
          {
            path: "/reports",
            element: <CustomerReportsLayout />,
            children: [
              { index: true, element: <CustomerReportsPage /> },
              { path: "create", element: <CreateSystemReportPage /> },
            ],
          },
        ],
      },
      {
        path: "/studio",
        element: <StudioPage />,
      },
      {
        path: "/terms",
        element: (
          <LegalDocumentPage
            key="customer-terms"
            type={TERM_TYPE.CUSTOMER_TERMS}
            fallbackTitle="Terms of Service"
            variant="terms"
          />
        ),
      },
      {
        path: "/privacy",
        element: (
          <LegalDocumentPage
            key="privacy-policy"
            type={TERM_TYPE.PRIVACY_POLICY}
            fallbackTitle="Privacy Policy"
            variant="privacy"
          />
        ),
      },
    ],
  },
  // ── Admin routes ──────────────────────────────────────────
  {
    element: <RequireAuth />,
    children: [
      {
        element: <RequireRole role={ROLE.ADMIN} />,
        children: [
          {
            element: <AdminLayout />,
            children: adminRoutes(),
          },
        ],
      },
    ],
  },
  // Publisher routes
  {
    element: <AppLayout showFooter={false} />,
    children: publisherRoutes(),
  },
];

// Living style guide for the redesign; only available in development builds.
if (import.meta.env.DEV) {
  const DesignSystemPage = lazy(
    () => import("@/features/design-system/DesignSystemPage"),
  );
  routes.push({
    element: <AppLayout />,
    children: [
      {
        path: "/design-system",
        element: (
          <Suspense fallback={null}>
            <DesignSystemPage />
          </Suspense>
        ),
      },
    ],
  });
}

// Any URL no route above matches. Added last so it never shadows a real route.
routes.push({
  element: <AppLayout />,
  children: [{ path: "*", element: <NotFoundPage /> }],
});

export const router = createBrowserRouter([
  {
    // Applies the light/dark theme and hosts app-wide UI such as toasts.
    element: <ThemeRoot />,
    errorElement: <RouteErrorPage />,
    children: routes,
  },
]);
