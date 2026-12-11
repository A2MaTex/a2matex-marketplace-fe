import { Link } from "react-router-dom";
import { FiArrowLeft, FiLayers, FiPlay, FiShoppingBag } from "react-icons/fi";
import BrandLogo from "@/common/components/layout/BrandLogo";
import { ThemeToggle } from "@/common/components/ui";
import styles from "../styles/AuthPageLayout.module.css";

const CAPABILITIES = [
  { icon: FiShoppingBag, text: "Find reviewed automation tools" },
  { icon: FiLayers, text: "Build workflows in Studio" },
  { icon: FiPlay, text: "Run them with the Launcher" },
];

/**
 * Split layout for sign-in, sign-up and password reset:
 * brand panel on the left, form card on the right (stacked on small screens).
 */
const AuthPageLayout = ({ headline, description, children }) => (
  <div className={styles.root}>
    <header className={styles.topbar}>
      <BrandLogo />
      <div className={styles.topbarActions}>
        <ThemeToggle />
        <Link to="/" className={styles.backLink}>
          <FiArrowLeft aria-hidden="true" />
          <span className={styles.backLong}>Back to&nbsp;</span>Marketplace
        </Link>
      </div>
    </header>

    <main className={styles.main}>
      <section className={styles.story} aria-labelledby="auth-story-title">
        <p className={styles.eyebrow}>A2MaTeX · Android automation</p>
        <h1 className={styles.headline} id="auth-story-title">
          {headline}
        </h1>
        <p className={styles.description}>{description}</p>
        <ul className={styles.capabilities}>
          {CAPABILITIES.map(({ icon: Icon, text }) => (
            <li key={text}>
              <span className={styles.capabilityIcon} aria-hidden="true">
                <Icon />
              </span>
              {text}
            </li>
          ))}
        </ul>
      </section>

      <div className={styles.formColumn}>{children}</div>
    </main>
  </div>
);

export default AuthPageLayout;
