import { useState } from "react";
import { Link } from "react-router-dom";
import { FiBox } from "react-icons/fi";
import { formatMinimumOffer } from "../utils/formatVnd";
import {
  buildMarketplaceImageUrl,
  selectMarketplaceMedia,
} from "../utils/marketplaceMedia";
import styles from "./ProductCard.module.css";

/** Catalog card: cover, icon, name, publisher, summary, starting price and version. */
const ProductCard = ({ product, showPublisher = true }) => {
  const [failedVisualIds, setFailedVisualIds] = useState(() => new Set());
  const [iconFailed, setIconFailed] = useState(false);
  const { cardVisuals, icon } = selectMarketplaceMedia(product.media);
  const visual = cardVisuals.find((item) => !failedVisualIds.has(item.id)) ?? null;
  const visualUrl = visual ? buildMarketplaceImageUrl(visual.staticId, "medium") : null;
  const iconUrl = icon ? buildMarketplaceImageUrl(icon.staticId, "small") : null;
  const detailUrl = `/products/${product.id}`;

  return (
    <article className={styles.card}>
      <div className={styles.visual}>
        {visualUrl ? (
          <img
            src={visualUrl}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setFailedVisualIds((current) => new Set(current).add(visual.id))}
          />
        ) : (
          <span className={styles.visualFallback} aria-hidden="true">
            <FiBox />
          </span>
        )}
      </div>

      <div className={styles.body}>
        <div className={styles.heading}>
          <span className={styles.icon} aria-hidden="true">
            {iconUrl && !iconFailed ? (
              <img src={iconUrl} alt="" loading="lazy" onError={() => setIconFailed(true)} />
            ) : (
              <FiBox />
            )}
          </span>
          <div className={styles.titleBlock}>
            <h3 className={styles.title}>
              {/* The whole card is clickable through this link's ::after. */}
              <Link to={detailUrl} className={styles.link}>
                {product.name}
              </Link>
            </h3>
            {showPublisher && (
              <Link
                className={styles.publisher}
                to={`/publishers/${encodeURIComponent(product.publisher.username)}`}
              >
                {product.publisher.displayName}
              </Link>
            )}
          </div>
        </div>

        <p className={styles.description}>{product.shortDescription}</p>

        <footer className={styles.footer}>
          <span className={styles.price}>
            {formatMinimumOffer(product.minimumSubscriptionOffer)}
          </span>
          <span className={styles.version}>v{product.currentRelease.version}</span>
        </footer>
      </div>
    </article>
  );
};

export default ProductCard;
