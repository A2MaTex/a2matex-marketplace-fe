import { FiCheckCircle, FiLock, FiLogIn, FiRefreshCw, FiShoppingCart } from "react-icons/fi";
import { Alert, Button } from "@/common/components/ui";
import { hasActiveProductAccess } from "@/features/commerce/model/entitlementAccess";
import { formatBalance, isZeroAmount } from "@/features/commerce/model/money";
import { formatOfferDuration, formatVnd } from "../utils/formatVnd";
import styles from "./PricingPanel.module.css";

/**
 * Purchase panel for the selected offer. `children` is the plan picker.
 * All purchase states come from usePurchase / useProductAccess.
 */
export default function PricingPanel({
  offer,
  productId,
  purchase,
  isAuthenticated,
  balance,
  activeEntitlements = [],
  currentOfferId = null,
  accessLoading,
  accessError,
  onRetryAccess,
  children,
}) {
  const offerBlocked = purchase.blockedOfferIds.has(offer.id);
  const blocked = offerBlocked || purchase.productPurchaseBlocked;
  const hasCurrentAccess = hasActiveProductAccess(activeEntitlements, productId);
  const isCurrentOffer = hasCurrentAccess && currentOfferId === offer.id;
  const isLockedOffer = hasCurrentAccess && !isCurrentOffer;
  const checkingAccess = isAuthenticated && accessLoading && !hasCurrentAccess;
  const accessCheckFailed = isAuthenticated && Boolean(accessError) && !hasCurrentAccess;
  const canShowNotes = !hasCurrentAccess && !checkingAccess && !accessCheckFailed;
  const returnTo = `/products/${productId}`;

  const renderAction = () => {
    if (!isAuthenticated) {
      return (
        <Button
          to={`/login?returnTo=${encodeURIComponent(returnTo)}`}
          size="lg"
          fullWidth
          leftIcon={<FiLogIn />}
        >
          Sign in to buy
        </Button>
      );
    }
    if (checkingAccess) {
      return (
        <Button size="lg" fullWidth loading disabled>
          Checking access
        </Button>
      );
    }
    if (accessCheckFailed) {
      return (
        <Button size="lg" fullWidth leftIcon={<FiRefreshCw />} onClick={onRetryAccess}>
          Retry access check
        </Button>
      );
    }
    if (isCurrentOffer) {
      return (
        <Button to="/my-products" size="lg" fullWidth leftIcon={<FiCheckCircle />}>
          View in My products
        </Button>
      );
    }
    if (isLockedOffer) {
      return (
        <Button size="lg" fullWidth disabled leftIcon={<FiLock />}>
          Locked
        </Button>
      );
    }
    if (purchase.hasUnresolvedOrderIntent) {
      return (
        <Button
          size="lg"
          fullWidth
          leftIcon={<FiRefreshCw />}
          onClick={purchase.reviewPendingPurchase}
        >
          Review pending purchase
        </Button>
      );
    }
    return (
      <Button
        size="lg"
        fullWidth
        disabled={blocked}
        leftIcon={<FiShoppingCart />}
        onClick={() => purchase.openConfirmation(offer)}
      >
        {isZeroAmount(offer.priceAmount) ? "Get access" : "Buy now"}
      </Button>
    );
  };

  return (
    <aside className={styles.panel} aria-label="Purchase">
      {hasCurrentAccess && (
        <Alert tone="success" title="You own this product">
          Open it from My products or the Launcher.
        </Alert>
      )}

      {children}

      <div className={styles.summary}>
        <div className={styles.priceRow}>
          <span className={styles.price}>{formatVnd(offer.priceAmount)}</span>
          <span className={styles.period}>/ {formatOfferDuration(offer).toLowerCase()}</span>
        </div>
        <dl className={styles.details}>
          <div>
            <dt>Plan</dt>
            <dd>{offer.type === "ONE_TIME" ? "One-time payment" : "Subscription"}</dd>
          </div>
          <div>
            <dt>Access period</dt>
            <dd>{formatOfferDuration(offer)}</dd>
          </div>
          {isAuthenticated && !hasCurrentAccess && (
            <div>
              <dt>Your balance</dt>
              <dd className={styles.mono}>{formatBalance(balance)} VND</dd>
            </div>
          )}
        </dl>
      </div>

      {canShowNotes && purchase.hasUnresolvedOrderIntent && (
        <Alert tone="warning" title="Previous checkout unconfirmed">
          We didn't get a clear response for an earlier checkout. Review it before buying
          again; its request key is kept so you won't be charged twice.
        </Alert>
      )}

      {canShowNotes && blocked && (
        <Alert tone="danger">
          {purchase.productPurchaseBlocked
            ? "Purchasing is unavailable for this product. Contact support for help with revoked access."
            : "This one-time plan was already used. Choose a subscription plan instead."}
        </Alert>
      )}

      {renderAction()}

      <p className={styles.footnote}>
        {isCurrentOffer
          ? "This plan matches your latest paid order."
          : isLockedOffer
            ? "Your current access must end before you can buy another plan."
            : "The final price and eligibility are confirmed by the server at checkout."}
      </p>
    </aside>
  );
}
