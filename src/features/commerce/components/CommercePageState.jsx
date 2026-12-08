import { FiLogIn, FiPackage } from "react-icons/fi";
import { Button, EmptyState, ErrorState, Skeleton } from "@/common/components/ui";
import styles from "./CommercePages.module.css";

export function CommerceLoading({ label = "Loading", rows = 3 }) {
  return (
    <div className={styles.loading} aria-busy="true" aria-label={label}>
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} height={72} radius={12} />
      ))}
    </div>
  );
}

export function CommerceEmpty({ title, message, actionLabel, actionTo = "/" }) {
  return (
    <EmptyState
      icon={<FiPackage />}
      title={title}
      description={message}
      action={actionLabel ? <Button to={actionTo}>{actionLabel}</Button> : null}
    />
  );
}

export function CommerceError({ error, onRetry, returnTo }) {
  const unauthorized = error?.status === 401;
  const forbidden = error?.status === 403;
  const notFound = error?.status === 404;

  if (unauthorized) {
    return (
      <EmptyState
        icon={<FiLogIn />}
        title="Sign in required"
        description="Sign in to see this page."
        action={
          <Button to={`/login?returnTo=${encodeURIComponent(returnTo)}`} leftIcon={<FiLogIn />}>
            Sign in
          </Button>
        }
      />
    );
  }

  return (
    <ErrorState
      title={forbidden ? "Access denied" : notFound ? "Not found" : "Couldn't load this page"}
      message={error?.message ?? "The requested data could not be loaded."}
      onRetry={onRetry && !forbidden ? onRetry : undefined}
    />
  );
}
