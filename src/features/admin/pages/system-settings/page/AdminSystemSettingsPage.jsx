import { useCallback, useEffect, useMemo, useState } from "react";
import { useBlocker } from "react-router-dom";
import { FiRefreshCw, FiSettings } from "react-icons/fi";
import {
  Alert,
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  PageHeader,
  Skeleton,
  useToast,
} from "@/common/components/ui";
import { adminSystemSettingApi } from "../api/adminSystemSettingApi";
import SepayBankAccountCard from "../components/SepayBankAccountCard";
import SystemSettingCard from "../components/SystemSettingCard";
import SaveSystemSettingDialog from "../components/SaveSystemSettingDialog";
import { useAdminSystemSettings } from "../hooks/useAdminSystemSettings";
import { parseSystemSettingUpdateResponse } from "../model/systemSettingContract";
import { toSystemSettingError } from "../model/systemSettingError";
import {
  createSystemSettingDraft,
  deriveSepayStatus,
  isSystemSettingDraftDirty,
  stableValue,
  validateSystemSettingDraft,
} from "../model/systemSettingForm";
import { settingGroup } from "../model/systemSettingPresentation";
import frame from "../../../components/layout/AdminPage.module.css";
import styles from "./AdminSystemSettingsPage.module.css";

const mergeServerSettings = (items, currentDrafts) => {
  const next = {};
  for (const setting of items) {
    const existing = currentDrafts[setting.key];
    if (existing && isSystemSettingDraftDirty(existing)) {
      next[setting.key] = {
        ...existing,
        stale:
          existing.stale ||
          existing.serverSnapshot !== stableValue(setting.value),
      };
    } else {
      next[setting.key] = createSystemSettingDraft(setting);
    }
  }
  return next;
};

const formatRefreshTime = (date) =>
  date ? new Intl.DateTimeFormat("en-GB", { timeStyle: "short" }).format(date) : null;

export default function AdminSystemSettingsPage() {
  const settings = useAdminSystemSettings();
  const [drafts, setDrafts] = useState({});
  const [saveAction, setSaveAction] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [syncedItems, setSyncedItems] = useState(null);
  const toast = useToast();

  // Fold fresh server values into the drafts, keeping edits the admin has not saved.
  if (syncedItems !== settings.items) {
    setSyncedItems(settings.items);
    setDrafts((current) => mergeServerSettings(settings.items, current));
  }

  const hasDirtyDraft = useMemo(
    () => Object.values(drafts).some(isSystemSettingDraftDirty),
    [drafts],
  );
  const shouldBlockNavigation = useCallback(
    ({ currentLocation, nextLocation }) =>
      hasDirtyDraft &&
      `${currentLocation.pathname}${currentLocation.search}` !==
        `${nextLocation.pathname}${nextLocation.search}`,
    [hasDirtyDraft],
  );
  const navigationBlocker = useBlocker(shouldBlockNavigation);

  useEffect(() => {
    if (!hasDirtyDraft) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [hasDirtyDraft]);

  const grouped = useMemo(
    () => ({
      commerce: settings.items.filter(
        (item) => settingGroup(item) === "commerce",
      ),
      sepay: settings.items.filter((item) => settingGroup(item) === "sepay"),
      other: settings.items.filter((item) => settingGroup(item) === "other"),
    }),
    [settings.items],
  );
  const sepayStatus = deriveSepayStatus(settings.items);

  const updateDraft = (key, field, value) => {
    setDrafts((current) => {
      const serverErrors = { ...current[key]?.serverErrors };
      delete serverErrors[field];
      return {
        ...current,
        [key]: {
          ...current[key],
          values: { ...current[key]?.values, [field]: value },
          serverErrors,
        },
      };
    });
  };

  const discardDraft = (setting) => {
    setDrafts((current) => ({
      ...current,
      [setting.key]: createSystemSettingDraft(setting),
    }));
  };

  const validationFor = (setting) => {
    const validation = validateSystemSettingDraft(setting, drafts[setting.key]);
    const serverErrors = drafts[setting.key]?.serverErrors ?? {};
    const errors = { ...validation.errors, ...serverErrors };
    Object.keys(errors).forEach(
      (key) => errors[key] === undefined && delete errors[key],
    );
    return {
      ...validation,
      errors,
      valid: validation.valid && Object.keys(errors).length === 0,
    };
  };

  const requestSave = (setting) => {
    const validation = validationFor(setting);
    if (!validation.valid || drafts[setting.key]?.stale) return;
    setSaveError(null);
    setSaveAction({ kind: "single", setting, value: validation.value });
  };

  const requestSepaySave = () => {
    if (grouped.sepay.length !== 3) return;
    const changes = grouped.sepay
      .filter((setting) => isSystemSettingDraftDirty(drafts[setting.key]))
      .map((setting) => ({
        setting,
        value: validationFor(setting).value,
      }));
    const canSave =
      changes.length > 0 &&
      grouped.sepay.every(
        (setting) =>
          validationFor(setting).valid && !drafts[setting.key]?.stale,
      );
    if (!canSave) return;
    setSaveError(null);
    setSaveAction({ kind: "sepay-group", changes });
  };

  const closeSaveDialog = useCallback(() => {
    if (saving) return;
    setSaveAction(null);
    setSaveError(null);
  }, [saving]);

  const confirmSave = async () => {
    if (!saveAction || saving) return;
    setSaving(true);
    setSaveError(null);
    const changes =
      saveAction.kind === "sepay-group"
        ? saveAction.changes
        : [{ setting: saveAction.setting, value: saveAction.value }];
    let activeChange = changes[0];
    try {
      for (const change of changes) {
        activeChange = change;
        const response = await adminSystemSettingApi.update(
          change.setting.key,
          change.value,
        );
        parseSystemSettingUpdateResponse(response);
        setDrafts((current) => {
          const next = { ...current };
          delete next[change.setting.key];
          return next;
        });
      }
      setSaveAction(null);
      toast.success(saveAction.kind === "sepay-group" ? "Bank account saved" : "Setting saved");
      settings.refetch();
    } catch (error) {
      const normalized = toSystemSettingError(error);
      setSaveError({
        ...normalized,
        message:
          saveAction.kind === "sepay-group"
            ? `${normalized.message} Some fields may already be saved; the page has been refreshed.`
            : normalized.message,
      });
      if (normalized.field) {
        setDrafts((current) => ({
          ...current,
          [activeChange.setting.key]: {
            ...current[activeChange.setting.key],
            serverErrors: {
              ...current[activeChange.setting.key]?.serverErrors,
              [normalized.field]: normalized.message,
            },
          },
        }));
      }
      if (
        saveAction.kind === "sepay-group" ||
        normalized.status === null ||
        normalized.status === 404 ||
        normalized.status >= 500
      ) {
        settings.refetch();
      }
    } finally {
      setSaving(false);
    }
  };

  const renderCard = (setting) => (
    <SystemSettingCard
      key={setting.key}
      setting={setting}
      draft={drafts[setting.key]}
      validation={validationFor(setting)}
      busy={saving && saveAction?.kind === "single" && saveAction.setting.key === setting.key}
      onChange={(field, value) => updateDraft(setting.key, field, value)}
      onDiscard={() => discardDraft(setting)}
      onSave={() => requestSave(setting)}
    />
  );

  const sepayValidations = Object.fromEntries(
    grouped.sepay.map((setting) => [setting.key, validationFor(setting)]),
  );
  const refreshed = formatRefreshTime(settings.refreshedAt);

  return (
    <div className={frame.page}>
      <div className={frame.inner}>
        <PageHeader
          title="System settings"
          description="Platform-wide values: the marketplace fee and the bank account customers top up to."
          meta={refreshed ? <span className={frame.sub}>Loaded at {refreshed}</span> : null}
          actions={
            <Button
              variant="secondary"
              leftIcon={<FiRefreshCw />}
              onClick={settings.refetch}
              loading={settings.refreshing}
              disabled={settings.loading}
            >
              Refresh
            </Button>
          }
        />

        {settings.error && settings.items.length > 0 ? <Alert tone="danger">{settings.error.message}</Alert> : null}

        {settings.loading ? (
          <div className={styles.grid}>
            <Skeleton height={220} />
            <Skeleton height={220} />
          </div>
        ) : settings.error && settings.items.length === 0 ? (
          <ErrorState
            title={settings.error.status === 403 ? "Permission required" : "Unable to load settings"}
            message={settings.error.message}
            onRetry={settings.error.retryable ? settings.refetch : undefined}
          />
        ) : settings.items.length === 0 ? (
          <EmptyState icon={<FiSettings />} title="No settings" description="The server has not published any settings." />
        ) : (
          <>
            {grouped.commerce.length ? (
              <section className={styles.section}>
                <h2 className={frame.sectionTitle}>Marketplace</h2>
                <div className={styles.grid}>{grouped.commerce.map(renderCard)}</div>
              </section>
            ) : null}

            {grouped.sepay.length ? (
              <section className={styles.section}>
                <h2 className={frame.sectionTitle}>Top-ups</h2>
                <SepayBankAccountCard
                  settings={grouped.sepay}
                  drafts={drafts}
                  validations={sepayValidations}
                  status={sepayStatus}
                  busy={saving && saveAction?.kind === "sepay-group"}
                  onChange={updateDraft}
                  onDiscard={() => grouped.sepay.forEach(discardDraft)}
                  onSave={requestSepaySave}
                />
              </section>
            ) : null}

            {grouped.other.length ? (
              <section className={styles.section}>
                <h2 className={frame.sectionTitle}>Other</h2>
                <div className={styles.grid}>{grouped.other.map(renderCard)}</div>
              </section>
            ) : null}
          </>
        )}
      </div>

      {saveAction ? (
        <SaveSystemSettingDialog
          action={saveAction}
          saving={saving}
          error={saveError}
          onCancel={closeSaveDialog}
          onConfirm={confirmSave}
        />
      ) : null}

      <ConfirmDialog
        open={navigationBlocker.state === "blocked"}
        onClose={() => navigationBlocker.reset?.()}
        onConfirm={() => navigationBlocker.proceed?.()}
        tone="danger"
        title="Leave without saving?"
        description="Your unsaved changes on this page will be lost."
        confirmLabel="Leave"
        cancelLabel="Stay"
      />
    </div>
  );
}
