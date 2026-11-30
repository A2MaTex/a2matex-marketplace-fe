import { Link } from "react-router-dom";
import logoForDark from "@/assets/text-logo.svg";
import logoForLight from "@/assets/text-logo-light.svg";
import styles from "./BrandLogo.module.css";

/** A2MaTeX word mark; picks the variant that is readable on the current theme. */
export default function BrandLogo({ to = "/", className = "" }) {
  return (
    <Link to={to} className={`${styles.logo} ${className}`} aria-label="A2MaTeX home">
      <img src={logoForLight} alt="" className={styles.onLight} />
      <img src={logoForDark} alt="" className={styles.onDark} />
    </Link>
  );
}
