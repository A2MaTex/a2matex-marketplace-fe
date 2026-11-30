import { useState } from "react";
import { FiSearch, FiX } from "react-icons/fi";
import { Button } from "@/common/components/ui";
import styles from "./SearchBar.module.css";

const QUICK_SEARCHES = ["TikTok automation", "Browser automation", "Telegram", "E-commerce"];

/** Large catalog search with suggested queries. */
const SearchBar = ({ initialQuery = "", onSearch, loading }) => {
  const [query, setQuery] = useState(initialQuery);

  const submit = (nextQuery) => onSearch?.(nextQuery.trim());

  return (
    <div className={styles.wrap}>
      <form
        className={styles.row}
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          submit(query);
        }}
      >
        <label className={styles.field}>
          <FiSearch className={styles.icon} aria-hidden="true" />
          <input
            type="search"
            className={styles.input}
            placeholder="Search by product name or description…"
            value={query}
            maxLength={100}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Search marketplace"
          />
          {query ? (
            <button
              type="button"
              className={styles.clear}
              onClick={() => {
                setQuery("");
                submit("");
              }}
              aria-label="Clear search"
            >
              <FiX aria-hidden="true" />
            </button>
          ) : null}
        </label>
        <Button type="submit" size="lg" loading={loading} className={styles.submit}>
          Search
        </Button>
      </form>

      <div className={styles.suggestions}>
        <span className={styles.suggestionsLabel}>Popular:</span>
        {QUICK_SEARCHES.map((tag) => (
          <button
            key={tag}
            type="button"
            className={styles.chip}
            onClick={() => {
              setQuery(tag);
              submit(tag);
            }}
          >
            {tag}
          </button>
        ))}
      </div>
    </div>
  );
};

export default SearchBar;
