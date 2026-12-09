import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  FiBox,
  FiDownload,
  FiEdit3,
  FiFile,
  FiPower,
  FiRefreshCw,
  FiUploadCloud,
  FiX,
} from "react-icons/fi";
import {
  Alert,
  Button,
  Card,
  ConfirmDialog,
  Dialog,
  EmptyState,
  ErrorState,
  FormField,
  IconButton,
  PageHeader,
  Pagination,
  SearchInput,
  Skeleton,
  StatusBadge,
  Tabs,
  TextField,
  Textarea,
  useToast,
} from "@/common/components/ui";
import { staticApi } from "@/common/api/static/staticApi";
import { CHUNK_SIZE, MAX_PARTS_PER_BATCH } from "@/constants/static";
import { uploadAllChunksWithRecovery } from "../../launcher-release/helpers/upload";
import { formatBytes, formatDate } from "../../launcher-release/helpers";
import {
  buildCreateReleaseBody,
  buildUpdateReleaseBody,
  getReleaseError,
  parseCreatedRelease,
  parseReleaseDetail,
  parseReleaseList,
  responseData,
} from "../model/releaseContract";
import frame from "../../../components/layout/AdminPage.module.css";
import styles from "./DistributionReleasePage.module.css";

const PAGE_SIZE = 10;

const pageFromParams = (params) => {
  const page = Number(params.get("page"));
  return Number.isInteger(page) && page > 0 ? page : 1;
};

export default function DistributionReleasePage({ config }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = pageFromParams(searchParams);
  const [list, setList] = useState({
    items: [],
    totalItems: 0,
    page,
    pageSize: PAGE_SIZE,
    totalPages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [detailRefreshKey, setDetailRefreshKey] = useState(0);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [editor, setEditor] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);
  const [mutatingId, setMutatingId] = useState(null);
  const [uploadState, setUploadState] = useState({ status: "idle" });
  const fileInputRef = useRef(null);
  const uploadAbortRef = useRef(null);
  const pendingSelectionRef = useRef(null);

  const toast = useToast();
  const showToast = useCallback(
    (type, message) => (type === "error" ? toast.error(message) : toast.success(message)),
    [toast],
  );

  useEffect(() => () => uploadAbortRef.current?.abort(), []);

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => {
      if (!controller.signal.aborted) {
        setLoading(true);
        setListError(null);
      }
    });

    config.api
      .getAllRelease({ page, pageSize: PAGE_SIZE }, { signal: controller.signal })
      .then((response) => {
        const next = parseReleaseList(response);
        setList(next);
        const pendingId = pendingSelectionRef.current;
        if (pendingId) {
          setSelectedId(pendingId);
          pendingSelectionRef.current = null;
          return;
        }
        setSelectedId((current) => {
          if (current && next.items.some((release) => release.id === current)) return current;
          return next.items.find((release) => release.isActive)?.id ?? next.items[0]?.id ?? null;
        });
      })
      .catch((error) => {
        if (error?.code === "ERR_CANCELED") return;
        setListError(getReleaseError(error, config.kindLabel));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [config, page, refreshKey]);

  useEffect(() => {
    if (!selectedId) {
      queueMicrotask(() => {
        setSelected(null);
        setDetailError(null);
      });
      return undefined;
    }

    const controller = new AbortController();
    queueMicrotask(() => {
      if (!controller.signal.aborted) {
        setDetailLoading(true);
        setDetailError(null);
      }
    });
    config.api
      .getDetailRelease(selectedId, { signal: controller.signal })
      .then((response) => setSelected(parseReleaseDetail(response)))
      .catch((error) => {
        if (error?.code === "ERR_CANCELED") return;
        setSelected(null);
        setDetailError(getReleaseError(error, config.kindLabel));
      })
      .finally(() => {
        if (!controller.signal.aborted) setDetailLoading(false);
      });

    return () => controller.abort();
  }, [config, detailRefreshKey, selectedId]);

  useEffect(() => {
    if (!loading && !listError && page > 1 && list.totalPages > 0 && page > list.totalPages) {
      setSearchParams({ page: String(list.totalPages) }, { replace: true });
    }
  }, [list.totalPages, listError, loading, page, setSearchParams]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return list.items.filter((release) => {
      if (statusFilter === "ACTIVE" && !release.isActive) return false;
      if (statusFilter === "INACTIVE" && release.isActive) return false;
      return !query || release.version.toLowerCase().includes(query) ||
        release.originalFileName.toLowerCase().includes(query);
    });
  }, [list.items, search, statusFilter]);

  const refreshAuthoritativeState = useCallback((releaseId) => {
    if (releaseId) setSelectedId(releaseId);
    setRefreshKey((value) => value + 1);
    setDetailRefreshKey((value) => value + 1);
  }, []);

  const runLifecycleAction = async () => {
    if (!confirmAction || mutatingId) return;
    const { type, release } = confirmAction;
    setMutatingId(release.id);
    setConfirmAction(null);
    try {
      if (type === "activate") await config.api.activateRelease(release.id);
      else await config.api.deactivateRelease(release.id);
      showToast("success", `${config.productName} ${release.version} ${type === "activate" ? "activated" : "deactivated"}.`);
    } catch (error) {
      const normalized = getReleaseError(error, config.kindLabel);
      showToast("error", normalized.message);
    } finally {
      refreshAuthoritativeState(release.id);
      setMutatingId(null);
    }
  };

  const cancelUpload = useCallback(() => {
    uploadAbortRef.current?.abort();
    uploadAbortRef.current = null;
    setUploadState({ status: "idle" });
  }, []);

  const startUpload = useCallback(async (file) => {
    if (!file || uploadState.status !== "idle") return;
    const validation = config.validateArtifact(file);
    if (validation) {
      showToast("error", validation);
      return;
    }

    const controller = new AbortController();
    uploadAbortRef.current = controller;
    setUploadState({ status: "uploading", file, progress: 0 });

    try {
      const totalChunks = Math.max(1, Math.ceil(file.size / CHUNK_SIZE));
      const firstPartNumbers = Array.from(
        { length: Math.min(totalChunks, MAX_PARTS_PER_BATCH) },
        (_, index) => index + 1,
      );
      const startResponse = await staticApi.startMultipartUpload(
        {
          originalFileName: file.name,
          lastModified: file.lastModified,
          contentType: config.artifactContentType,
          size: file.size,
          prefix: config.uploadPrefix,
          requestedPartNumbers: firstPartNumbers,
        },
        { signal: controller.signal },
      );
      const startData = responseData(startResponse) ?? {};

      if (startData.staticId && !startData.sessionId) {
        const uploaded = {
          staticId: startData.staticId,
          originalFileName: startData.originalFileName ?? file.name,
          size: startData.size ?? file.size,
        };
        setUploadState({ status: "uploaded", file, progress: 100, uploaded });
        setEditor({ mode: "create", staticFile: uploaded });
        return;
      }

      const sessionId = startData.sessionId?.id ?? startData.sessionId;
      let uploadUrls = startData.uploadUrls ?? startData.urls ?? [];
      if (!sessionId || uploadUrls.length === 0) throw new Error("Invalid multipart start response");

      let completedChunks = 0;
      const parts = [];
      let nextPartNumber = firstPartNumbers.length + 1;
      while (uploadUrls.length > 0) {
        const batch = await uploadAllChunksWithRecovery({
          file,
          sessionId,
          uploadUrls,
          signal: controller.signal,
          onChunkDone: () => {
            completedChunks += 1;
            setUploadState({
              status: "uploading",
              file,
              progress: Math.min(99, Math.round((completedChunks / totalChunks) * 99)),
            });
          },
        });
        parts.push(...batch);
        if (nextPartNumber > totalChunks) break;
        const requestedPartNumbers = Array.from(
          { length: Math.min(MAX_PARTS_PER_BATCH, totalChunks - nextPartNumber + 1) },
          (_, index) => nextPartNumber + index,
        );
        const urlsResponse = await staticApi.getUrlsForRetry(
          { sessionId, partNumbers: requestedPartNumbers },
          { signal: controller.signal },
        );
        uploadUrls = responseData(urlsResponse)?.uploadUrls ?? [];
        if (!uploadUrls.length) throw new Error("Unable to obtain multipart URLs");
        nextPartNumber += requestedPartNumbers.length;
      }

      parts.sort((left, right) => left.partNumber - right.partNumber);
      const completeResponse = await staticApi.completeMultipartUpload(
        { sessionId, parts },
        { signal: controller.signal },
      );
      const uploaded = responseData(completeResponse);
      if (!uploaded?.staticId) throw new Error("Invalid multipart completion response");
      setUploadState({ status: "uploaded", file, progress: 100, uploaded });
      setEditor({ mode: "create", staticFile: uploaded });
    } catch (error) {
      if (error?.name === "AbortError" || error?.code === "ERR_CANCELED") return;
      showToast("error", getReleaseError(error, config.kindLabel).message);
      setUploadState({ status: "idle" });
    } finally {
      uploadAbortRef.current = null;
    }
  }, [config, showToast, uploadState.status]);

  const saveEditor = async (values) => {
    if (editor.mode === "create") {
      const response = await config.api.createRelease(
        buildCreateReleaseBody({ ...values, staticId: editor.staticFile.staticId }),
      );
      const created = parseCreatedRelease(response);
      pendingSelectionRef.current = created.id;
      setEditor(null);
      setUploadState({ status: "idle" });
      if (page !== 1) setSearchParams({ page: "1" });
      else refreshAuthoritativeState(created.id);
      showToast("success", `${config.productName} release registered.`);
      return;
    }

    const release = editor.release;
    const body = buildUpdateReleaseBody({
      ...values,
      initialVersion: release.version,
      initialReleaseNotes: release.releaseNotes,
      canEditVersion: config.canEditVersion(release),
    });
    if (!Object.keys(body).length) {
      setEditor(null);
      return;
    }
    await config.api.updateRelease(release.id, body);
    setEditor(null);
    refreshAuthoritativeState(release.id);
    showToast("success", `${config.productName} release updated.`);
  };

  const changePage = (nextPage) => {
    setSearchParams(nextPage > 1 ? { page: String(nextPage) } : {});
  };

  const isUploading = uploadState.status === "uploading";

  return (
    <div className={frame.page}>
      <div className={frame.inner}>
        <PageHeader
          title={`${config.productName} releases`}
          description={config.description}
          actions={
            <Button
              variant="secondary"
              leftIcon={<FiRefreshCw />}
              onClick={() => setRefreshKey((v) => v + 1)}
              loading={loading}
            >
              Refresh
            </Button>
          }
        />

        {config.uploadEnabled ? (
          <Card padding="sm">
            {uploadState.status === "idle" ? (
              <button
                type="button"
                className={styles.drop}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  startUpload(event.dataTransfer.files?.[0]);
                }}
              >
                <FiUploadCloud aria-hidden="true" className={styles.dropIcon} />
                <span className={frame.stack}>
                  <strong>Upload a new {config.productName} release</strong>
                  <span className={frame.sub}>
                    Drop the file here or click to choose. {config.artifactHint}.
                  </span>
                </span>
              </button>
            ) : (
              <div className={styles.upload} aria-live="polite">
                <FiFile aria-hidden="true" className={styles.dropIcon} />
                <div className={styles.uploadInfo}>
                  <span className={styles.uploadLine}>
                    <strong>{uploadState.file?.name}</strong>
                    <span className={frame.sub}>
                      {formatBytes(uploadState.file?.size)} · {isUploading ? `${uploadState.progress}%` : "Uploaded"}
                    </span>
                  </span>
                  <span className={styles.progress}>
                    <span style={{ width: `${uploadState.progress}%` }} />
                  </span>
                </div>
                {isUploading ? (
                  <Button variant="ghost" onClick={cancelUpload}>
                    Cancel
                  </Button>
                ) : (
                  <span className={frame.badges}>
                    <Button onClick={() => setEditor({ mode: "create", staticFile: uploadState.uploaded })}>
                      Add details
                    </Button>
                    <IconButton label="Start over" icon={<FiX />} onClick={cancelUpload} />
                  </span>
                )}
              </div>
            )}
            <input
              ref={fileInputRef}
              hidden
              type="file"
              accept={config.accept}
              onChange={(event) => {
                startUpload(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </Card>
        ) : (
          <Alert tone="info" title="Uploads are not available yet">
            {config.uploadBlockedReason}
          </Alert>
        )}

        <div className={styles.layout}>
          <Card padding="none" className={styles.listCard}>
            <div className={styles.listTools}>
              <SearchInput
                label="Filter releases"
                placeholder="Version or file name"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              <Tabs
                id={`${config.kindLabel}-release-status`}
                label="Status"
                value={statusFilter}
                onChange={setStatusFilter}
                items={[
                  { id: "ALL", label: "All" },
                  { id: "ACTIVE", label: "Live" },
                  { id: "INACTIVE", label: "Not live" },
                ]}
              />
            </div>
            {loading ? (
              <div className={styles.listBody}>
                <Skeleton height={56} />
                <Skeleton height={56} />
                <Skeleton height={56} />
              </div>
            ) : listError ? (
              <ErrorState
                title={listError.status === 403 ? "Permission required" : "Unable to load releases"}
                message={listError.message}
                onRetry={listError.retryable ? () => setRefreshKey((v) => v + 1) : undefined}
              />
            ) : filteredItems.length === 0 ? (
              <EmptyState
                compact
                icon={<FiBox />}
                title={list.items.length ? "No matches" : "No releases yet"}
                description={list.items.length ? "Nothing on this page matches." : "Upload the first installer above."}
              />
            ) : (
              <ul className={styles.list}>
                {filteredItems.map((release) => (
                  <li key={release.id}>
                    <button
                      type="button"
                      className={`${styles.item} ${selectedId === release.id ? styles.itemActive : ""}`}
                      aria-current={selectedId === release.id ? "true" : undefined}
                      onClick={() => setSelectedId(release.id)}
                    >
                      <span className={styles.itemTop}>
                        <strong>{release.version}</strong>
                        <LiveBadge active={release.isActive} />
                      </span>
                      <span className={frame.sub}>
                        {formatBytes(release.size)} · {formatDate(release.publishedAt || release.createdAt)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {!loading && !listError && list.totalPages > 1 ? (
              <div className={styles.listFoot}>
                <Pagination
                  page={list.page}
                  pageCount={list.totalPages}
                  total={list.totalItems}
                  pageSize={list.pageSize}
                  onChange={changePage}
                />
              </div>
            ) : null}
          </Card>

          <Card padding="none" className={styles.detailCard}>
            {!selectedId ? (
              <EmptyState icon={<FiBox />} title="No release selected" description="Pick a release on the left." />
            ) : detailLoading ? (
              <div className={styles.listBody}>
                <Skeleton height={40} width="40%" />
                <Skeleton height={120} />
              </div>
            ) : detailError ? (
              <ErrorState
                title="Unable to load this release"
                message={detailError.message}
                onRetry={detailError.retryable ? () => setDetailRefreshKey((v) => v + 1) : undefined}
              />
            ) : selected ? (
              <ReleaseDetail
                release={selected}
                config={config}
                mutating={mutatingId === selected.id}
                onEdit={() => setEditor({ mode: "edit", release: selected })}
                onActivate={() => setConfirmAction({ type: "activate", release: selected })}
                onDeactivate={() => setConfirmAction({ type: "deactivate", release: selected })}
                onToast={showToast}
              />
            ) : null}
          </Card>
        </div>
      </div>

      {editor ? (
        <ReleaseEditorDialog editor={editor} config={config} onClose={() => setEditor(null)} onSave={saveEditor} />
      ) : null}
      <ConfirmDialog
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={runLifecycleAction}
        tone={confirmAction?.type === "deactivate" ? "danger" : "primary"}
        title={
          confirmAction
            ? `${confirmAction.type === "activate" ? "Make" : "Take"} ${config.productName} ${confirmAction.release.version} ${confirmAction.type === "activate" ? "live" : "offline"}?`
            : ""
        }
        description={
          confirmAction?.type === "activate"
            ? "It replaces the current live release. To roll back, make an older release live again."
            : `No ${config.productName} release will be available to download until you make another one live.`
        }
        confirmLabel={confirmAction?.type === "activate" ? "Make live" : "Take offline"}
      />
    </div>
  );
}

function LiveBadge({ active }) {
  return <StatusBadge status={active ? "ACTIVE" : "INACTIVE"} label={active ? "Live" : "Not live"} />;
}

function ReleaseDetail({ release, config, mutating, onEdit, onActivate, onDeactivate, onToast }) {
  const download = async () => {
    try {
      const response = await staticApi.getFileDownloadUrl(release.staticId);
      const downloadUrl = responseData(response)?.downloadUrl;
      if (!downloadUrl) throw new Error("Missing download URL");
      const anchor = document.createElement("a");
      anchor.href = downloadUrl;
      anchor.download = release.static.originalFileName;
      anchor.rel = "noopener";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } catch (error) {
      onToast("error", getReleaseError(error, config.kindLabel).message);
    }
  };

  return (
    <>
      <div className={styles.detailHead}>
        <div className={frame.stack}>
          <span className={frame.badges}>
            <h2 className={styles.version}>{release.version}</h2>
            <LiveBadge active={release.isActive} />
          </span>
          <span className={frame.sub}>{release.static.originalFileName}</span>
        </div>
        <span className={frame.badges}>
          <Button variant="secondary" leftIcon={<FiDownload />} onClick={download}>
            Download
          </Button>
          <Button variant="secondary" leftIcon={<FiEdit3 />} onClick={onEdit}>
            Edit
          </Button>
          {!release.isActive ? (
            <Button leftIcon={<FiPower />} onClick={onActivate} loading={mutating}>
              Make live
            </Button>
          ) : null}
          {release.isActive && config.supportsDeactivate ? (
            <Button variant="danger" leftIcon={<FiPower />} onClick={onDeactivate} loading={mutating}>
              Take offline
            </Button>
          ) : null}
        </span>
      </div>
      <div className={styles.detailBody}>
        <dl className={frame.fields}>
          <div>
            <dt>Size</dt>
            <dd>{formatBytes(release.static.size)}</dd>
          </div>
          <div>
            <dt>File type</dt>
            <dd className={frame.mono}>{release.static.contentType}</dd>
          </div>
          <div>
            <dt>Published</dt>
            <dd>{formatDate(release.publishedAt)}</dd>
          </div>
          <div>
            <dt>Created</dt>
            <dd>{formatDate(release.createdAt)}</dd>
          </div>
          <div>
            <dt>Updated</dt>
            <dd>{formatDate(release.updatedAt)}</dd>
          </div>
        </dl>
        <section className={frame.stack}>
          <h3 className={frame.sectionTitle}>Release notes</h3>
          {release.releaseNotes ? (
            <p className={frame.prose}>{release.releaseNotes}</p>
          ) : (
            <p className={frame.muted}>No release notes.</p>
          )}
        </section>
      </div>
    </>
  );
}

function ReleaseEditorDialog({ editor, config, onClose, onSave }) {
  const release = editor.release;
  const creating = editor.mode === "create";
  const [version, setVersion] = useState(release?.version ?? "");
  const [releaseNotes, setReleaseNotes] = useState(release?.releaseNotes ?? "");
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const canEditVersion = !release || config.canEditVersion(release);

  const submit = async (event) => {
    event.preventDefault();
    const versionError = config.validateVersion(version);
    if (versionError) {
      setError({ field: "version", message: versionError });
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave({ version, releaseNotes });
    } catch (saveError) {
      setError({ message: getReleaseError(saveError, config.kindLabel).message });
      setSaving(false);
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      dismissible={!saving}
      title={creating ? `New ${config.productName} release` : `Edit ${release.version}`}
      description={
        creating && editor.staticFile
          ? `${editor.staticFile.originalFileName} · ${formatBytes(editor.staticFile.size)}`
          : undefined
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="release-editor-form" loading={saving}>
            {creating ? "Add release" : "Save"}
          </Button>
        </>
      }
    >
      <form id="release-editor-form" onSubmit={submit} className={frame.stackLg} noValidate>
        <TextField
          label="Version"
          required
          data-autofocus
          value={version}
          onChange={(event) => {
            setVersion(event.target.value);
            setError(null);
          }}
          disabled={!canEditVersion}
          placeholder={config.versionPlaceholder}
          hint={!canEditVersion ? "A live release keeps its version. Take it offline to change it." : undefined}
          error={error?.field === "version" ? error.message : undefined}
        />
        <FormField label="Release notes" hint={creating ? "New releases are not live until you make them live." : undefined}>
          <Textarea
            value={releaseNotes}
            onChange={(event) => setReleaseNotes(event.target.value)}
            rows={6}
            placeholder="What changed in this release"
          />
        </FormField>
        {error && !error.field ? <Alert tone="danger">{error.message}</Alert> : null}
      </form>
    </Dialog>
  );
}
