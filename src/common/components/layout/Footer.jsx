import { Link } from "react-router-dom";
import BrandLogo from "./BrandLogo";
import styles from "./Footer.module.css";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "Marketplace", to: "/" },
      { label: "Desktop Launcher", to: "/launcher" },
      { label: "Studio", to: "/studio" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "My products", to: "/my-products" },
      { label: "Orders", to: "/orders" },
      { label: "Wallet", to: "/wallet" },
      { label: "Profile", to: "/profile" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Terms of Service", to: "/terms" },
      { label: "Privacy Policy", to: "/privacy" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <BrandLogo />
          <p className={styles.tagline}>
            Build Android automation in Studio, publish it on Marketplace, run it
            with Launcher.
          </p>
        </div>
        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title} className={styles.column}>
            <h2 className={styles.columnTitle}>{column.title}</h2>
            <ul>
              {column.links.map((link) => (
                <li key={link.to}>
                  <Link to={link.to}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className={styles.bottom}>
        <p>© {new Date().getFullYear()} A2MaTeX. All rights reserved.</p>
      </div>
    </footer>
  );
}
