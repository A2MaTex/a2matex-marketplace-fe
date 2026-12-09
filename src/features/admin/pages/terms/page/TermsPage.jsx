import { useEffect, useMemo, useState } from "react";
import { FiFileText, FiPlus, FiUpload } from "react-icons/fi";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  PageHeader,
  SearchInput,
  Select,
  Skeleton,
  StatusBadge,
  Tabs,
  useToast,
} from "@/common/components/ui";
import { formatCommerceDate } from "@/features/commerce/model/date";
import { termApi } from "@/features/term/termApi";
import TERM_TYPE from "@/constants/term";
import TERM_STATUS from "@/constants/termStatus";
import CreateTermModal from "../components/CreateTermModal";
import { TERM_TYPE_OPTIONS } from "../components/termTypeOptions";
import frame from "../../../components/layout/AdminPage.module.css";
import styles from "./TermsPage.module.css";

const TYPE_TABS = TERM_TYPE_OPTIONS.map((option) => ({ id: option.value, label: option.label }));

const STATUS_OPTIONS = [
  { value: "", label: "Any status" },
  { value: TERM_STATUS.ACTIVE, label: "Published" },
  { value: TERM_STATUS.DRAFT, label: "Draft" },
  { value: TERM_STATUS.ARCHIVED, label: "Archived" },
];

const STATUS_LABEL = { ACTIVE: "Published", DRAFT: "Draft", ARCHIVED: "Archived" };

const when = (value) => (value ? formatCommerceDate(value, { withTime: true }) : "—");

const readItems = (res) => res?.data?.data?.items ?? res?.data?.items ?? [];
const readDetail = (res) => res?.data?.data ?? res?.data ?? {};

/** Admin: draft and publish the publisher terms, customer terms and privacy policy. */
export default function TermsPage() {
  const toast = useToast();
  const [terms, setTerms] = useState([]);
  const [listState, setListState] = useState({ loading: true, error: false });
  const [reloadKey, setReloadKey] = useState(0);
  const [details, setDetails] = useState({}); // id -> detail, or { failed: true }
  const [activeType, setActiveType] = useState(TERM_TYPE.PUBLISHER_TERMS);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [pickedId, setPickedId] = useState(null);
  const [creating, setCreating] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    let active = true;
    termApi
      .getAllTerms()
      .then((res) => active && (setTerms(readItems(res)), setListState({ loading: false, error: false })))
      .catch(() => active && setListState({ loading: false, error: true }));
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return terms.filter(
      (term) =>
        term.type === activeType &&
        (!statusFilter || term.status === statusFilter) &&
        (!query || term.title?.toLowerCase().includes(query) || term.version?.toLowerCase().includes(query)),
    );
  }, [terms, activeType, statusFilter, search]);

  // Keep the picked document if it is still in the list, otherwise show the first one.
  const selectedId = filtered.some((term) => term.id === pickedId) ? pickedId : (filtered[0]?.id ?? null);
  const detail = selectedId ? details[selectedId] : undefined;

  useEffect(() => {
    if (!selectedId || details[selectedId]) return undefined;
    let active = true;
    termApi
      .getTerm(selectedId)
      .then((res) => active && setDetails((current) => ({ ...current, [selectedId]: readDetail(res) })))
      .catch(() => active && setDetails((current) => ({ ...current, [selectedId]: { failed: true } })));
    return () => {
      active = false;
    };
  }, [selectedId, details]);

  const base = terms.find((term) => term.id === selectedId);
  const selected = base ? { ...base, ...(detail?.failed ? {} : detail) } : null;
  const current = terms.find((term) => term.type === activeType && term.status === TERM_STATUS.ACTIVE);

  const publish = async () => {
    if (!selected) return;
    setPublishing(true);
    try {
      await termApi.changeTermStatus(selected.id, TERM_STATUS.ACTIVE);
      const now = new Date().toISOString();
      setTerms((list) =>
        list.map((term) => {
          if (term.type !== selected.type) return term;
          if (term.id === selected.id) return { ...term, status: TERM_STATUS.ACTIVE, publishedAt: now };
          return term.status === TERM_STATUS.ACTIVE ? { ...term, status: TERM_STATUS.ARCHIVED } : term;
        }),
      );
      setDetails((cache) => {
        const next = { ...cache };
        delete next[selected.id];
        return next;
      });
      setConfirming(false);
      toast.success("Published", `${selected.title} ${selected.version} is now in effect.`);
    } catch {
      toast.error("Couldn't publish", "Try again.");
    } finally {
      setPublishing(false);
    }
  };

  const handleCreated = (term) => {
    setTerms((list) => [term, ...list]);
    setDetails((cache) => ({ ...cache, [term.id]: term }));
    setActiveType(term.type);
    setStatusFilter("");
    setSearch("");
    setPickedId(term.id);
    setCreating(false);
    toast.success("Draft saved", `${term.title} ${term.version}`);
  };

  return (
    <div className={frame.page}>
      <div className={frame.inner}>
        <PageHeader
          title="Terms & policy"
          description="Each document has one published version. Publishing a draft archives the version before it."
          actions={
            <Button leftIcon={<FiPlus />} onClick={() => setCreating(true)}>
              New draft
            </Button>
          }
        />

        <Tabs
          id="term-type"
          label="Document"
          value={activeType}
          onChange={setActiveType}
          items={TYPE_TABS.map((tab) => ({
            ...tab,
            count: terms.filter((term) => term.type === tab.id).length,
          }))}
        />

        {listState.error ? (
          <ErrorState
            title="Unable to load documents"
            message="The list of terms could not be loaded."
            onRetry={() => {
              setListState({ loading: true, error: false });
              setReloadKey((key) => key + 1);
            }}
          />
        ) : (
          <div className={styles.layout}>
            <Card padding="none" className={styles.listCard}>
              <div className={styles.listTools}>
                <SearchInput
                  label="Search versions"
                  placeholder="Title or version"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                <Select
                  aria-label="Status"
                  value={statusFilter}
                  options={STATUS_OPTIONS}
                  onChange={(event) => setStatusFilter(event.target.value)}
                />
              </div>
              {listState.loading ? (
                <div className={styles.listBody}>
                  <Skeleton height={64} />
                  <Skeleton height={64} />
                </div>
              ) : filtered.length === 0 ? (
                <EmptyState compact title="No versions" description="Nothing matches, or no draft exists yet." />
              ) : (
                <ul className={styles.list}>
                  {filtered.map((term) => (
                    <li key={term.id}>
                      <button
                        type="button"
                        className={`${styles.item} ${term.id === selectedId ? styles.itemActive : ""}`}
                        aria-current={term.id === selectedId ? "true" : undefined}
                        onClick={() => setPickedId(term.id)}
                      >
                        <span className={styles.itemTop}>
                          <strong>{term.version}</strong>
                          <StatusBadge status={term.status} label={STATUS_LABEL[term.status]} />
                        </span>
                        <span className={styles.itemTitle}>{term.title}</span>
                        <span className={frame.sub}>
                          {term.status === TERM_STATUS.ACTIVE
                            ? `Published ${when(term.publishedAt)}`
                            : `Updated ${when(term.updatedAt)}`}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card padding="none" className={styles.docCard}>
              {!selected ? (
                <EmptyState
                  icon={<FiFileText />}
                  title="No document selected"
                  description="Pick a version on the left, or write a new draft."
                />
              ) : (
                <>
                  <div className={styles.docHead}>
                    <div className={frame.stack}>
                      <span className={frame.badges}>
                        <StatusBadge status={selected.status} label={STATUS_LABEL[selected.status]} />
                        <Badge tone="neutral">{selected.version}</Badge>
                      </span>
                      <h2 className={styles.docTitle}>{selected.title}</h2>
                      <span className={frame.sub}>
                        Created {when(selected.createdAt)}
                        {selected.publishedAt ? ` · Published ${when(selected.publishedAt)}` : ""}
                      </span>
                    </div>
                    {selected.status !== TERM_STATUS.ACTIVE ? (
                      <Button leftIcon={<FiUpload />} onClick={() => setConfirming(true)}>
                        Publish
                      </Button>
                    ) : null}
                  </div>
                  <div className={styles.docBody}>
                    {detail === undefined ? (
                      <div className={frame.stack}>
                        <Skeleton height={16} width="60%" />
                        <Skeleton height={16} width="90%" />
                        <Skeleton height={16} width="80%" />
                      </div>
                    ) : detail.failed ? (
                      <p className={frame.muted}>The text of this version couldn't be loaded.</p>
                    ) : selected.content ? (
                      <div className={styles.rich} dangerouslySetInnerHTML={{ __html: selected.content }} />
                    ) : (
                      <p className={frame.muted}>This version has no text.</p>
                    )}
                  </div>
                </>
              )}
            </Card>
          </div>
        )}
      </div>

      {creating ? (
        <CreateTermModal defaultType={activeType} onClose={() => setCreating(false)} onCreated={handleCreated} />
      ) : null}
      <ConfirmDialog
        open={confirming}
        onClose={() => !publishing && setConfirming(false)}
        onConfirm={publish}
        loading={publishing}
        title={`Publish ${selected?.version ?? ""}?`}
        description={
          current && current.id !== selected?.id
            ? `It replaces ${current.version}, which is archived. Users may be asked to accept the new version.`
            : "Users may be asked to accept this version."
        }
        confirmLabel="Publish"
      />
    </div>
  );
}
