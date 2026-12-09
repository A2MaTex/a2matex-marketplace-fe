import { FiCode } from "react-icons/fi";
import frame from "../../../components/layout/AdminPage.module.css";
import styles from "../page/SubmissionReview.module.css";

const MAX_PREVIEW_CHARACTERS = 4_096;

/** Collapsible raw JSON, cut after 4 KB so huge payloads don't freeze the page. */
export default function JsonInspector({ title, value }) {
  const serialized = JSON.stringify(value, null, 2);
  const truncated = serialized.length > MAX_PREVIEW_CHARACTERS;
  return (
    <details className={styles.json}>
      <summary>
        <FiCode aria-hidden="true" />
        {title}
        {truncated ? <span className={styles.none}>(first 4 KB)</span> : null}
      </summary>
      <pre className={frame.pre}>
        {truncated ? `${serialized.slice(0, MAX_PREVIEW_CHARACTERS)}\n…` : serialized}
      </pre>
    </details>
  );
}
