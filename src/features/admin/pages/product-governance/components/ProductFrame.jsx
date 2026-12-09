import { FiArrowLeft } from "react-icons/fi";
import { Link } from "react-router-dom";
import frame from "../../../components/layout/AdminPage.module.css";
import styles from "../page/ProductGovernance.module.css";

/** Page frame for product / release detail pages: back link plus children. */
export function ProductFrame({ backTo, backLabel, backState, children }) {
  return (
    <div className={frame.page}>
      <div className={frame.inner}>
        <Link className={frame.back} to={backTo} state={backState}>
          <FiArrowLeft aria-hidden="true" /> {backLabel}
        </Link>
        {children}
      </div>
    </div>
  );
}

/** Overview / Releases links under a product header. */
export function ProductSubnav({ productId, active, listFrom }) {
  return (
    <nav className={styles.subnav} aria-label="Product sections">
      <Link
        to={`/admin/products/${productId}`}
        state={{ from: listFrom }}
        aria-current={active === "overview" ? "page" : undefined}
      >
        Overview
      </Link>
      <Link
        to={`/admin/products/${productId}/releases`}
        state={{ productListFrom: listFrom }}
        aria-current={active === "releases" ? "page" : undefined}
      >
        Releases
      </Link>
    </nav>
  );
}
