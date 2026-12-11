import { isRouteErrorResponse, useRouteError } from "react-router-dom";
import { FiAlertTriangle, FiCompass, FiLock } from "react-icons/fi";
import { Button, Spinner } from "@/common/components/ui";
import BrandLogo from "@/common/components/layout/BrandLogo";
import styles from "./StatusPage.module.css";

function StatusMessage({ code, icon, title, description, actions }) {
  return (
    <section className={styles.status} aria-labelledby="status-title">
      <span className={styles.icon} aria-hidden="true">
        {icon}
      </span>
      {code && <p className={styles.code}>{code}</p>}
      <h1 id="status-title" className={styles.title}>
        {title}
      </h1>
      <p className={styles.description}>{description}</p>
      <div className={styles.actions}>{actions}</div>
    </section>
  );
}

/** Shown inside the app layout for any URL that matches no route. */
export function NotFoundPage() {
  return (
    <div className={styles.page}>
      <StatusMessage
        code="404"
        icon={<FiCompass />}
        title="Page not found"
        description="The page you're looking for doesn't exist or has moved. Check the address, or head back to the marketplace."
        actions={
          <>
            <Button to="/">Go to marketplace</Button>
            <Button variant="secondary" onClick={() => window.history.back()}>
              Go back
            </Button>
          </>
        }
      />
    </div>
  );
}

/**
 * Root error boundary. Replaces React Router's developer screen when a page
 * throws while rendering or loading. It renders without the app layout, since
 * the layout itself may be what failed.
 */
export function RouteErrorPage() {
  const error = useRouteError();
  const notFound = isRouteErrorResponse(error) && error.status === 404;

  if (import.meta.env.DEV && !notFound) console.error(error);

  return (
    <div className={`${styles.page} ${styles.standalone}`}>
      <BrandLogo className={styles.logo} />
      {notFound ? (
        <StatusMessage
          code="404"
          icon={<FiCompass />}
          title="Page not found"
          description="The page you're looking for doesn't exist or has moved."
          actions={<Button to="/">Go to marketplace</Button>}
        />
      ) : (
        <StatusMessage
          icon={<FiAlertTriangle />}
          title="Something went wrong"
          description="This page hit an unexpected error. Reload to try again. If it keeps happening, go back to the marketplace."
          actions={
            <>
              <Button onClick={() => window.location.reload()}>Reload page</Button>
              <Button variant="secondary" to="/">
                Go to marketplace
              </Button>
            </>
          }
        />
      )}
    </div>
  );
}

/** Full-page message for signed-in users who lack the role a section needs. */
export function ForbiddenPage({ accessLabel = "Admin" }) {
  return (
    <div className={`${styles.page} ${styles.standalone}`}>
      <BrandLogo className={styles.logo} />
      <StatusMessage
        code="403"
        icon={<FiLock />}
        title={`${accessLabel} access required`}
        description="Your account doesn't have access to this page. If you think it should, ask an administrator."
        actions={<Button to="/">Go to marketplace</Button>}
      />
    </div>
  );
}

/** Full-page loading state used while access is being checked. */
export function CheckingAccessPage() {
  return (
    <div className={`${styles.page} ${styles.standalone}`} aria-busy="true">
      <Spinner size={24} label="Checking access" />
      <p className={styles.description}>Checking access…</p>
    </div>
  );
}
