import { FiCheck } from "react-icons/fi";
import { formatOfferDuration, formatVnd } from "../utils/formatVnd";
import styles from "./LicenseTier.module.css";

const cx = (...names) => names.filter(Boolean).join(" ");

/** Plan picker (radio group) shown in the purchase panel. */
export default function LicenseTier({ offers, selectedOfferId, onSelect, currentOfferId = null }) {
  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>Choose a plan</legend>
      {offers.map((offer) => {
        const selected = offer.id === selectedOfferId;
        const current = offer.id === currentOfferId;
        const lifetime = offer.type === "ONE_TIME";
        return (
          <label key={offer.id} className={cx(styles.option, selected && styles.selected)}>
            <input
              type="radio"
              name="product-offer"
              value={offer.id}
              checked={selected}
              onChange={() => onSelect(offer.id)}
              className={styles.radio}
            />
            <span className={styles.marker} aria-hidden="true">
              {selected && <FiCheck />}
            </span>
            <span className={styles.text}>
              <span className={styles.name}>
                {lifetime ? "Lifetime" : `${formatOfferDuration(offer)}`}
                {current && <span className={styles.current}>Your plan</span>}
              </span>
              <span className={styles.type}>
                {lifetime ? "One-time payment" : "Subscription"}
              </span>
            </span>
            <span className={styles.price}>{formatVnd(offer.priceAmount)}</span>
          </label>
        );
      })}
    </fieldset>
  );
}
