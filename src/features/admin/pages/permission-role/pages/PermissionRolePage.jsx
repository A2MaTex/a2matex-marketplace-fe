import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FiChevronDown,
  FiChevronRight,
  FiPlus,
  FiSave,
  FiShield,
  FiTrash2,
} from "react-icons/fi";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  IconButton,
  Input,
  PageHeader,
  SearchInput,
  Select,
  Skeleton,
  Switch,
  useToast,
} from "@/common/components/ui";
import { permissionRoleApi } from "../api/permissionRoleApi";
import CreatePermissionDialog from "../components/CreatePermissionDialog";
import { HTTP_METHODS } from "../components/httpMethods";
import CreateRoleDialog from "../components/CreateRoleDialog";
import frame from "../../../components/layout/AdminPage.module.css";
import styles from "./PermissionRolePage.module.css";

const METHOD_OPTIONS = [
  { value: "ALL", label: "Any method" },
  ...HTTP_METHODS.map((method) => ({ value: method, label: method })),
];

const METHOD_TONE = { GET: "info", POST: "success", PUT: "warning", PATCH: "warning", DELETE: "danger" };

const sameSet = (a, b) => a.size === b.size && [...a].every((id) => b.has(id));

const matches = (permission, query) =>
  [permission.name, permission.path, permission.description, permission.module, permission.method].some(
    (value) => value?.toLowerCase().includes(query),
  );

/** Admin: roles on the left, the API permissions of the selected role on the right. */
export default function PermissionRolePage() {
  const toast = useToast();
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [loadState, setLoadState] = useState({ loading: true, error: null });
  const [selectedRoleId, setSelectedRoleId] = useState(null);
  const [assignedIds, setAssignedIds] = useState(new Set());
  const [draftIds, setDraftIds] = useState(new Set());
  const [roleLoading, setRoleLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [roleSearch, setRoleSearch] = useState("");
  const [permFilter, setPermFilter] = useState("");
  const [method, setMethod] = useState("ALL");
  const [assignedOnly, setAssignedOnly] = useState(false);
  const [expanded, setExpanded] = useState(new Set());

  const [creatingRole, setCreatingRole] = useState(false);
  const [permissionModule, setPermissionModule] = useState(null); // null = closed, "" = any module
  const [editing, setEditing] = useState(null); // { id, name, description }
  const [updating, setUpdating] = useState(false);
  const [confirm, setConfirm] = useState(null); // { kind: "role"|"permission"|"revokeAll", target }
  const [confirmBusy, setConfirmBusy] = useState(false);

  // State is only set once the requests finish, so this is safe to call from an effect.
  const fetchAll = useCallback(() => {
    Promise.all([permissionRoleApi.getAllRoles(), permissionRoleApi.getAllPermissions()])
      .then(([rolesData, permsData]) => {
        setRoles(rolesData);
        setPermissions(permsData);
        setSelectedRoleId((current) => current ?? rolesData[0]?.id ?? null);
        setLoadState({ loading: false, error: null });
      })
      .catch(() => setLoadState({ loading: false, error: "Roles and permissions could not be loaded." }));
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const retry = () => {
    setLoadState({ loading: true, error: null });
    fetchAll();
  };

  useEffect(() => {
    if (!selectedRoleId) return undefined;
    let active = true;
    permissionRoleApi
      .getRolePermissions(selectedRoleId)
      .then((ids) => {
        if (!active) return;
        setAssignedIds(new Set(ids));
        setDraftIds(new Set(ids));
      })
      .catch(() => active && toast.error("Couldn't load this role's permissions"))
      .finally(() => active && setRoleLoading(false));
    return () => {
      active = false;
    };
  }, [selectedRoleId, toast]);

  const selectRole = (roleId) => {
    if (roleId === selectedRoleId) return;
    setRoleLoading(true);
    setPermFilter("");
    setMethod("ALL");
    setAssignedOnly(false);
    setEditing(null);
    setSelectedRoleId(roleId);
  };

  const selectedRole = roles.find((role) => role.id === selectedRoleId);
  const isDirty = !sameSet(draftIds, assignedIds);

  const filteredRoles = useMemo(() => {
    const query = roleSearch.trim().toLowerCase();
    return roles.filter(
      (role) =>
        !query || role.name.toLowerCase().includes(query) || role.description?.toLowerCase().includes(query),
    );
  }, [roles, roleSearch]);

  const groups = useMemo(() => {
    const query = permFilter.trim().toLowerCase();
    const byModule = new Map();
    permissions.forEach((permission) => {
      if (!byModule.has(permission.module)) byModule.set(permission.module, { all: [], visible: [] });
      const group = byModule.get(permission.module);
      group.all.push(permission);
      const visible =
        (method === "ALL" || permission.method === method) &&
        (!query || matches(permission, query)) &&
        (!assignedOnly || draftIds.has(permission.id));
      if (visible) group.visible.push(permission);
    });
    return [...byModule.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .filter(([, group]) => group.visible.length > 0);
  }, [permissions, permFilter, method, assignedOnly, draftIds]);
  const filtering = Boolean(permFilter.trim()) || method !== "ALL" || assignedOnly;

  const updateDraft = (ids, add) =>
    setDraftIds((current) => {
      const next = new Set(current);
      ids.forEach((id) => (add ? next.add(id) : next.delete(id)));
      return next;
    });

  const toggleModule = (module) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(module)) next.delete(module);
      else next.add(module);
      return next;
    });

  const save = async () => {
    if (!selectedRoleId || !isDirty) return;
    setSaving(true);
    try {
      await permissionRoleApi.saveRolePermissions(selectedRoleId, [...draftIds]);
      setAssignedIds(new Set(draftIds));
      setRoles((current) =>
        current.map((role) => (role.id === selectedRoleId ? { ...role, permissionCount: draftIds.size } : role)),
      );
      toast.success("Permissions saved", `${selectedRole?.name} now has ${draftIds.size}.`);
    } catch {
      toast.error("Couldn't save", "Try again.");
    } finally {
      setSaving(false);
    }
  };

  const requestSave = () => {
    if (draftIds.size === 0) setConfirm({ kind: "revokeAll" });
    else save();
  };

  const createRole = async (role) => {
    try {
      const id = await permissionRoleApi.createRole(role);
      setRoles((current) => [...current, { id, ...role, permissionCount: 0 }]);
      setCreatingRole(false);
      selectRole(id);
      toast.success("Role created", role.name);
      return true;
    } catch {
      toast.error("Couldn't create the role", "Try again.");
      return false;
    }
  };

  const createPermission = async (permission) => {
    try {
      const id = await permissionRoleApi.createPermission(permission);
      setPermissions((current) => [...current, { id, ...permission }]);
      setExpanded((current) => new Set(current).add(permission.module));
      setPermissionModule(null);
      toast.success("Permission created", permission.name);
      return true;
    } catch {
      toast.error("Couldn't create the permission", "Try again.");
      return false;
    }
  };

  const saveEdit = async () => {
    const data = { name: editing.name.trim(), description: editing.description.trim() };
    if (!data.name || !data.description) return;
    setUpdating(true);
    try {
      await permissionRoleApi.updatePermission(editing.id, data);
      setPermissions((current) => current.map((p) => (p.id === editing.id ? { ...p, ...data } : p)));
      setEditing(null);
      toast.success("Permission updated");
    } catch {
      toast.error("Couldn't update the permission", "Try again.");
    } finally {
      setUpdating(false);
    }
  };

  const runConfirm = async () => {
    if (confirm.kind === "revokeAll") {
      setConfirm(null);
      save();
      return;
    }
    setConfirmBusy(true);
    try {
      if (confirm.kind === "role") {
        await permissionRoleApi.deleteRole(confirm.target.id);
        const rest = roles.filter((role) => role.id !== confirm.target.id);
        setRoles(rest);
        if (selectedRoleId === confirm.target.id) {
          setSelectedRoleId(rest[0]?.id ?? null);
          setRoleLoading(Boolean(rest[0]));
        }
        toast.success("Role deleted", confirm.target.name);
      } else {
        const id = confirm.target.id;
        await permissionRoleApi.deletePermission(id);
        setPermissions((current) => current.filter((p) => p.id !== id));
        setAssignedIds((current) => new Set([...current].filter((x) => x !== id)));
        setDraftIds((current) => new Set([...current].filter((x) => x !== id)));
        toast.success("Permission deleted", confirm.target.name);
      }
      setConfirm(null);
    } catch {
      toast.error("Couldn't delete", "Try again.");
    } finally {
      setConfirmBusy(false);
    }
  };

  const header = (
    <PageHeader
      title="Roles & permissions"
      description="Pick a role, tick the API permissions it should have, then save."
      actions={
        <>
          <Button variant="secondary" leftIcon={<FiPlus />} onClick={() => setPermissionModule("")}>
            New permission
          </Button>
          <Button leftIcon={<FiPlus />} onClick={() => setCreatingRole(true)}>
            New role
          </Button>
        </>
      }
    />
  );

  if (loadState.loading || loadState.error) {
    return (
      <div className={frame.page}>
        <div className={frame.inner}>
          {header}
          {loadState.error ? (
            <ErrorState title="Unable to load" message={loadState.error} onRetry={retry} />
          ) : (
            <div className={styles.layout}>
              <Skeleton height={320} />
              <Skeleton height={320} />
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={frame.page}>
      <div className={frame.inner}>
        {header}

        <div className={styles.layout}>
          <Card padding="none" className={styles.rolesCard}>
            <div className={styles.rolesHead}>
              <strong>Roles</strong>
              <span className={frame.sub}>{roles.length}</span>
            </div>
            <div className={styles.rolesSearch}>
              <SearchInput
                label="Search roles"
                placeholder="Search roles"
                value={roleSearch}
                onChange={(event) => setRoleSearch(event.target.value)}
              />
            </div>
            <ul className={styles.roleList}>
              {filteredRoles.map((role) => {
                const active = role.id === selectedRoleId;
                const count = active ? draftIds.size : role.permissionCount;
                return (
                  <li key={role.id} className={active ? styles.roleActive : undefined}>
                    <button type="button" className={styles.roleButton} onClick={() => selectRole(role.id)}>
                      <span className={styles.roleName}>
                        <FiShield aria-hidden="true" />
                        {role.name}
                      </span>
                      {role.description ? <span className={frame.sub}>{role.description}</span> : null}
                      {/* The roles API has no count; show one only once this role's permissions are loaded. */}
                      {count != null || role.accountCount != null ? (
                        <span className={frame.sub}>
                          {[
                            count != null ? `${count} permission${count === 1 ? "" : "s"}` : null,
                            role.accountCount != null
                              ? `${role.accountCount} account${role.accountCount === 1 ? "" : "s"}`
                              : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      ) : null}
                    </button>
                    <IconButton
                      label={`Delete ${role.name}`}
                      size="sm"
                      variant="ghost"
                      className={styles.roleDelete}
                      onClick={() => setConfirm({ kind: "role", target: role })}
                      icon={<FiTrash2 />}
                    />
                  </li>
                );
              })}
              {filteredRoles.length === 0 ? <li className={styles.noRoles}>No roles match.</li> : null}
            </ul>
          </Card>

          <Card padding="none" className={styles.matrix}>
            {selectedRole ? (
              <>
                <div className={styles.matrixHead}>
                  <div className={frame.stack}>
                    <h2 className={styles.roleTitle}>{selectedRole.name}</h2>
                    <span className={frame.sub}>
                      {draftIds.size} of {permissions.length} permissions
                      {isDirty ? " · unsaved changes" : ""}
                    </span>
                  </div>
                  <span className={frame.badges}>
                    {isDirty ? (
                      <Button variant="ghost" onClick={() => setDraftIds(new Set(assignedIds))} disabled={saving}>
                        Undo changes
                      </Button>
                    ) : null}
                    <Button leftIcon={<FiSave />} onClick={requestSave} disabled={!isDirty} loading={saving}>
                      Save
                    </Button>
                  </span>
                </div>

                <div className={styles.matrixTools}>
                  <div className={frame.grow}>
                    <SearchInput
                      label="Filter permissions"
                      placeholder="Name, path or module"
                      value={permFilter}
                      onChange={(event) => setPermFilter(event.target.value)}
                    />
                  </div>
                  <Select
                    aria-label="Method"
                    value={method}
                    options={METHOD_OPTIONS}
                    onChange={(event) => setMethod(event.target.value)}
                  />
                  <Switch label="Ticked only" checked={assignedOnly} onChange={setAssignedOnly} />
                </div>

                {roleLoading ? (
                  <div className={styles.matrixBody}>
                    <Skeleton height={48} />
                    <Skeleton height={48} />
                    <Skeleton height={48} />
                  </div>
                ) : groups.length === 0 ? (
                  <EmptyState
                    compact
                    title={filtering ? "No permissions match" : "No permissions yet"}
                    description={filtering ? "Change the filters." : "Create the first permission."}
                  />
                ) : (
                  <div className={styles.matrixBody}>
                    {groups.map(([module, group]) => {
                      const open = expanded.has(module) || filtering;
                      const ticked = group.all.filter((p) => draftIds.has(p.id)).length;
                      return (
                        <section key={module} className={styles.module}>
                          <div className={styles.moduleHead}>
                            <button
                              type="button"
                              className={styles.moduleToggle}
                              aria-expanded={open}
                              onClick={() => toggleModule(module)}
                            >
                              {open ? <FiChevronDown aria-hidden="true" /> : <FiChevronRight aria-hidden="true" />}
                              <strong>{module}</strong>
                              <span className={frame.sub}>
                                {ticked}/{group.all.length}
                              </span>
                              <span className={styles.meter} aria-hidden="true">
                                <span style={{ width: `${(ticked / group.all.length) * 100}%` }} />
                              </span>
                            </button>
                            <span className={styles.moduleActions}>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => updateDraft(group.all.map((p) => p.id), true)}
                                disabled={ticked === group.all.length}
                              >
                                Tick all
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => updateDraft(group.all.map((p) => p.id), false)}
                                disabled={ticked === 0}
                              >
                                Clear
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                leftIcon={<FiPlus />}
                                onClick={() => setPermissionModule(module)}
                              >
                                Add
                              </Button>
                            </span>
                          </div>

                          {open ? (
                            <ul className={styles.permList}>
                              {group.visible.map((permission) => {
                                const isEditing = editing?.id === permission.id;
                                return (
                                  <li key={permission.id} className={styles.perm}>
                                    <input
                                      type="checkbox"
                                      className={styles.check}
                                      checked={draftIds.has(permission.id)}
                                      onChange={() =>
                                        updateDraft([permission.id], !draftIds.has(permission.id))
                                      }
                                      aria-label={`Allow ${permission.name}`}
                                    />
                                    {isEditing ? (
                                      <div className={styles.editFields}>
                                        <Input
                                          aria-label="Name"
                                          value={editing.name}
                                          onChange={(event) => setEditing({ ...editing, name: event.target.value })}
                                          autoFocus
                                        />
                                        <Input
                                          aria-label="Description"
                                          value={editing.description}
                                          onChange={(event) =>
                                            setEditing({ ...editing, description: event.target.value })
                                          }
                                          onKeyDown={(event) => {
                                            if (event.key === "Enter") saveEdit();
                                            if (event.key === "Escape") setEditing(null);
                                          }}
                                        />
                                      </div>
                                    ) : (
                                      <div className={styles.permText}>
                                        <span className={styles.permName}>
                                          {permission.name}
                                          {permission.scope ? <Badge tone="neutral">Own only</Badge> : null}
                                        </span>
                                        <span className={styles.endpoint}>
                                          <Badge tone={METHOD_TONE[permission.method] ?? "neutral"}>
                                            {permission.method}
                                          </Badge>
                                          <code>{permission.path}</code>
                                        </span>
                                        <span className={frame.sub}>{permission.description}</span>
                                      </div>
                                    )}
                                    <span className={styles.permActions}>
                                      {isEditing ? (
                                        <>
                                          <Button
                                            size="sm"
                                            onClick={saveEdit}
                                            loading={updating}
                                            disabled={!editing.name.trim() || !editing.description.trim()}
                                          >
                                            Save
                                          </Button>
                                          <Button size="sm" variant="ghost" onClick={() => setEditing(null)} disabled={updating}>
                                            Cancel
                                          </Button>
                                        </>
                                      ) : (
                                        <>
                                          <Button
                                            size="sm"
                                            variant="ghost"
                                            disabled={Boolean(editing)}
                                            onClick={() =>
                                              setEditing({
                                                id: permission.id,
                                                name: permission.name,
                                                description: permission.description,
                                              })
                                            }
                                          >
                                            Edit
                                          </Button>
                                          <IconButton
                                            label={`Delete ${permission.name}`}
                                            size="sm"
                                            variant="ghost"
                                            disabled={Boolean(editing)}
                                            onClick={() => setConfirm({ kind: "permission", target: permission })}
                                            icon={<FiTrash2 />}
                                          />
                                        </>
                                      )}
                                    </span>
                                  </li>
                                );
                              })}
                            </ul>
                          ) : null}
                        </section>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              <EmptyState
                icon={<FiShield />}
                title="No role selected"
                description="Create a role to start assigning permissions."
              />
            )}
          </Card>
        </div>
      </div>

      {creatingRole ? <CreateRoleDialog onClose={() => setCreatingRole(false)} onCreate={createRole} /> : null}
      {permissionModule !== null ? (
        <CreatePermissionDialog
          module={permissionModule}
          onClose={() => setPermissionModule(null)}
          onCreate={createPermission}
        />
      ) : null}
      <ConfirmDialog
        open={Boolean(confirm)}
        onClose={() => !confirmBusy && setConfirm(null)}
        onConfirm={runConfirm}
        loading={confirmBusy}
        tone="danger"
        title={
          confirm?.kind === "role"
            ? `Delete the ${confirm.target.name} role?`
            : confirm?.kind === "permission"
              ? `Delete "${confirm.target.name}"?`
              : `Remove every permission from ${selectedRole?.name}?`
        }
        description={
          confirm?.kind === "role"
            ? "Accounts with this role lose what it allowed."
            : confirm?.kind === "permission"
              ? "It is removed from every role."
              : "People with this role will not be able to call any protected API."
        }
        confirmLabel={confirm?.kind === "revokeAll" ? "Remove all and save" : "Delete"}
      />
    </div>
  );
}
