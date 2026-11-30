"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { ApiError, clientApi, vulcanPath } from "@/lib/client-api";
import {
  capabilityLine,
  columnFields,
  formFields,
  getModule,
  moduleApiKey,
  type ModuleDef,
  type ModuleField,
} from "@/lib/modules";

type Row = Record<string, unknown>;

type ListBody = {
  data?: unknown;
  meta?: { page: number; limit: number; total: number; totalPages: number } | null;
};

type Mode =
  | { type: "create" }
  | { type: "edit"; row: Row }
  | { type: "view"; row: Row; loading: boolean; error: string };

export function ResourceManager({ moduleKey }: { moduleKey: string }) {
  const resource = getModule(moduleKey);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const appliedQuery = useRef("");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [rows, setRows] = useState<Row[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [mode, setMode] = useState<Mode | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Row | null>(null);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = query.trim();
      if (appliedQuery.current === next) return;
      appliedQuery.current = next;
      setPage(1);
      setLoading(true);
      setDebouncedQuery(next);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    if (!resource) return;
    const controller = new AbortController();
    const params = new URLSearchParams({
      page: String(page),
      limit: String(resource.pageSize ?? 20),
    });
    if (resource.sortBy) params.set("sortBy", resource.sortBy);
    if (resource.sortOrder) params.set("sortOrder", resource.sortOrder);
    if (debouncedQuery) params.set("search", debouncedQuery);
    for (const filter of resource.filters) {
      const value = filters[filter.key]?.trim() ?? "";
      if (/^[1-9]\d*$/.test(value)) params.set(filter.key, value);
    }

    clientApi<ListBody>(vulcanPath(moduleApiKey(resource), undefined, params.toString()), {
      signal: controller.signal,
    })
      .then((body) => {
        setRows(Array.isArray(body.data) ? (body.data as Row[]) : []);
        setTotal(body.meta?.total ?? 0);
        setTotalPages(Math.max(1, body.meta?.totalPages ?? 1));
        setError("");
      })
      .catch((cause) => {
        if (controller.signal.aborted) return;
        setRows([]);
        setError(cause instanceof ApiError ? cause.message : "Could not load records.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [debouncedQuery, filters, resource, page, reloadKey]);

  useEffect(() => {
    if (!mode && !pendingDelete) return;
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setMode(null);
      setPendingDelete(null);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode, pendingDelete]);

  if (!resource) return <p className="text-sm text-muted">This resource is not set up.</p>;

  const columns = columnFields(resource);
  const editable = formFields(resource);

  async function openView(row: Row) {
    const id = recordId(row, resource!.idField);
    setMode({ type: "view", row, loading: Boolean(id), error: "" });
    if (!id) return;
    try {
      const body = await clientApi<{ data?: Row }>(vulcanPath(moduleApiKey(resource!), id));
      setMode({
        type: "view",
        row: body.data && typeof body.data === "object" ? body.data : row,
        loading: false,
        error: "",
      });
    } catch (cause) {
      setMode({
        type: "view",
        row,
        loading: false,
        error: cause instanceof ApiError ? cause.message : "Could not load this record.",
      });
    }
  }

  async function save(values: Record<string, string>) {
    if (!resource) return;
    const payload = buildPayload(resource, values);
    setActionError("");
    if (mode?.type === "edit") {
      const id = recordId(mode.row, resource.idField);
      if (!id) throw new ApiError("This record has no id.", 400);
      await clientApi(vulcanPath(moduleApiKey(resource), id), {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
    } else {
      await clientApi(vulcanPath(moduleApiKey(resource)), {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setPage(1);
    }
    setMode(null);
    setLoading(true);
    setReloadKey((current) => current + 1);
  }

  async function remove(row: Row) {
    if (!resource) return;
    const id = recordId(row, resource.idField);
    if (!id) throw new ApiError("This record has no id.", 400);
    setActionError("");
    await clientApi(vulcanPath(moduleApiKey(resource), id), { method: "DELETE" });
    setPendingDelete(null);
    setLoading(true);
    setReloadKey((current) => current + 1);
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">{resource.label}</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">{resource.description}</p>
        </div>
        <nav className="flex items-center gap-2 text-sm text-muted" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-primary">
            Home
          </Link>
          <span aria-hidden="true">›</span>
          <span className="text-foreground">{resource.label}</span>
        </nav>
      </header>

      <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-[var(--card-shadow)]">
        <div className="flex flex-col gap-3 px-5 py-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-semibold text-foreground">{resource.label}</h2>
            <p className="mt-1 text-sm text-muted">
              {loading ? "Loading" : `${total} record${total === 1 ? "" : "s"}`}
              {" · "}
              {capabilityLine(resource)}
            </p>
          </div>
          <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:justify-end">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={`Search by ${resource.searchLabel}`}
              className="h-11 w-full rounded-lg border border-border bg-white px-4 text-sm outline-none focus:border-primary sm:max-w-xs"
              aria-label={`Search ${resource.label} by ${resource.searchLabel}`}
            />
            {resource.filters.map((filter) => (
              <input
                key={filter.key}
                value={filters[filter.key] ?? ""}
                inputMode="numeric"
                placeholder={filter.label}
                aria-label={filter.label}
                onChange={(event) => {
                  setLoading(true);
                  setPage(1);
                  setFilters((current) => ({ ...current, [filter.key]: event.target.value }));
                }}
                className="h-11 w-full rounded-lg border border-border bg-white px-4 text-sm outline-none focus:border-primary sm:max-w-[160px]"
              />
            ))}
            {resource.create ? (
              <button
                type="button"
                onClick={() => {
                  setActionError("");
                  setMode({ type: "create" });
                }}
                className="h-11 rounded-lg bg-primary px-4 text-sm font-medium text-white hover:bg-primary-hover"
              >
                Add {resource.singular.toLowerCase()}
              </button>
            ) : null}
          </div>
        </div>
        {error ? <p className="border-t border-border px-5 py-3 text-sm text-danger">{error}</p> : null}
        {actionError ? <p className="px-4 py-3 text-sm text-danger">{actionError}</p> : null}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-t border-border text-left text-sm">
            <thead className="text-muted">
              <tr>
                {columns.map((field) => (
                  <th key={field.key} className="px-5 py-3 text-xs font-medium">
                    {field.label}
                  </th>
                ))}
                <th className="px-5 py-3 text-right text-xs font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const id = recordId(row, resource.idField);
                return (
                  <tr key={id ?? JSON.stringify(row)} className="border-t border-border hover:bg-surface-muted/70">
                    {columns.map((field) => {
                      const text = displayValue(row[field.key]);
                      return (
                        <td key={field.key} className="max-w-[240px] truncate px-5 py-4 text-nav-text" title={text}>
                          {isStatusField(field.key) && text !== "—" ? (
                            <StatusPill value={text} />
                          ) : (
                            text
                          )}
                        </td>
                      );
                    })}
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openView(row)}
                          className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-primary hover:bg-nav-active"
                        >
                          View
                        </button>
                        {resource.update ? (
                          <button
                            type="button"
                            onClick={() => {
                              setActionError("");
                              setMode({ type: "edit", row });
                            }}
                            className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-primary hover:bg-nav-active"
                          >
                            Edit
                          </button>
                        ) : null}
                        {resource.delete ? (
                          <button
                            type="button"
                            onClick={() => {
                              setActionError("");
                              setPendingDelete(row);
                            }}
                            className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-danger hover:bg-surface-muted"
                          >
                            Delete
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {!loading && rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + 1} className="px-4 py-12 text-center text-muted">
                    {error ? "Records could not be loaded." : `No ${resource.label.toLowerCase()} match.`}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-border px-4 py-3 text-sm">
          <p className="text-muted">
            Page {page} of {totalPages}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => {
                setLoading(true);
                setPage((current) => Math.max(1, current - 1));
              }}
              className="h-9 rounded-lg border border-border px-3 font-medium disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => {
                setLoading(true);
                setPage((current) => current + 1);
              }}
              className="h-9 rounded-lg border border-border px-3 font-medium disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {mode?.type === "view" ? (
        <ViewDialog
          resource={resource}
          mode={mode}
          onClose={() => setMode(null)}
          onEdit={
            resource.update
              ? () => {
                  setActionError("");
                  setMode({ type: "edit", row: mode.row });
                }
              : undefined
          }
        />
      ) : null}

      {mode?.type === "create" || mode?.type === "edit" ? (
        <RecordDialog
          resource={resource}
          fields={editable}
          mode={mode}
          onClose={() => setMode(null)}
          onSave={save}
          onError={setActionError}
        />
      ) : null}

      {pendingDelete ? (
        <ConfirmDialog
          title={`Delete this ${resource.singular.toLowerCase()}?`}
          body="This sends a delete to the Vridhi API. Deleted dependents, career goals, and assessments stay hidden from the list."
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => remove(pendingDelete)}
          onError={setActionError}
        />
      ) : null}
    </div>
  );
}

function ViewDialog({
  resource,
  mode,
  onClose,
  onEdit,
}: {
  resource: ModuleDef;
  mode: Extract<Mode, { type: "view" }>;
  onClose: () => void;
  onEdit?: () => void;
}) {
  const id = recordId(mode.row, resource.idField);
  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-slate-950/40 p-4" onClick={onClose}>
      <div
        onClick={(event) => event.stopPropagation()}
        className="mx-auto my-4 w-full max-w-2xl rounded-2xl border border-border bg-surface p-5 shadow-[var(--card-shadow)]"
      >
        <h2 className="font-display text-xl font-semibold">
          {resource.singular}
          {id ? ` #${id}` : ""}
        </h2>
        {mode.loading ? <p className="mt-3 text-sm text-muted">Loading record</p> : null}
        {mode.error ? <p className="mt-3 text-sm text-danger">{mode.error}</p> : null}
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          {resource.fields.map((field) => (
            <div key={field.key} className={field.kind === "textarea" ? "sm:col-span-2" : ""}>
              <dt className="text-xs font-medium text-muted">{field.label}</dt>
              <dd className="mt-1 text-sm break-words">{displayValue(mode.row[field.key])}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-5 flex justify-end gap-2">
          {onEdit ? (
            <button
              type="button"
              onClick={onEdit}
              className="h-10 rounded-lg border border-border px-4 text-sm font-medium"
            >
              Edit
            </button>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-white"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function RecordDialog({
  resource,
  fields,
  mode,
  onClose,
  onSave,
  onError,
}: {
  resource: ModuleDef;
  fields: ModuleField[];
  mode: Extract<Mode, { type: "create" | "edit" }>;
  onClose: () => void;
  onSave: (values: Record<string, string>) => Promise<void>;
  onError: (message: string) => void;
}) {
  const initial = mode.type === "edit" ? mode.row : {};
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((field) => [field.key, inputValue(field, initial[field.key])])),
  );
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const message = validate(resource, fields, values, mode.type === "create");
    if (message) {
      setError(message);
      return;
    }
    setPending(true);
    setError("");
    try {
      await onSave(values);
    } catch (cause) {
      const text = cause instanceof ApiError ? cause.message : "Could not save this record.";
      setError(text);
      onError(text);
      setPending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-slate-950/40 p-4" onClick={onClose}>
      <form
        onClick={(event) => event.stopPropagation()}
        onSubmit={submit}
        className="mx-auto my-4 max-h-[calc(100vh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-surface p-5 shadow-[var(--card-shadow)]"
      >
        <h2 className="font-display text-xl font-semibold">
          {mode.type === "create"
            ? `Add ${resource.singular.toLowerCase()}`
            : `Edit ${resource.singular.toLowerCase()}`}
        </h2>
        <div className="mt-4 grid gap-4">
          {fields.map((field) => (
            <label key={field.key} className="grid gap-1.5 text-sm">
              <span className="font-medium">
                {field.label}
                {field.required ? <span className="text-danger"> *</span> : null}
              </span>
              <FieldControl
                field={field}
                value={values[field.key] ?? ""}
                onChange={(next) => setValues((current) => ({ ...current, [field.key]: next }))}
              />
            </label>
          ))}
        </div>
        {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-lg border border-border px-4 text-sm font-medium"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={pending}
            className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-60"
          >
            {pending ? "Saving" : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}

function FieldControl({
  field,
  value,
  onChange,
}: {
  field: ModuleField;
  value: string;
  onChange: (value: string) => void;
}) {
  const className =
    "w-full rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary";

  if (field.kind === "textarea") {
    return (
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={4}
        className={`${className} py-2`}
      />
    );
  }

  if (field.kind === "boolean") {
    return (
      <select value={value} onChange={(event) => onChange(event.target.value)} className={`${className} h-10`}>
        <option value="">Select</option>
        <option value="true">Yes</option>
        <option value="false">No</option>
      </select>
    );
  }

  return (
    <input
      value={value}
      inputMode={field.kind === "integer" ? "numeric" : undefined}
      onChange={(event) => onChange(event.target.value)}
      className={`${className} h-10`}
    />
  );
}

function ConfirmDialog({
  title,
  body,
  onCancel,
  onConfirm,
  onError,
}: {
  title: string;
  body: string;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
  onError: (message: string) => void;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function confirm() {
    setPending(true);
    setError("");
    try {
      await onConfirm();
    } catch (cause) {
      const text = cause instanceof ApiError ? cause.message : "Could not delete this record.";
      setError(text);
      onError(text);
      setPending(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/40 p-4">
      <div className="mx-auto my-4 w-full max-w-sm rounded-2xl border border-border bg-surface p-5">
        <h2 className="font-display text-lg font-semibold">{title}</h2>
        <p className="mt-2 text-sm leading-6 text-muted">{body}</p>
        {error ? <p className="mt-3 text-sm text-danger">{error}</p> : null}
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="h-10 rounded-lg border border-border px-4 text-sm font-medium"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={pending}
            className="h-10 rounded-lg bg-danger px-4 text-sm font-semibold text-white disabled:opacity-60"
          >
            {pending ? "Deleting" : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

function StatusPill({ value }: { value: string }) {
  const tone = /cancel|fail|closed|inactive|reject/i.test(value)
    ? "text-danger"
    : /pending|progress|partial/i.test(value)
      ? "text-warning"
      : /active|open|certified|employed|yes|true|chosen|complete/i.test(value)
        ? "text-success"
        : "text-muted";
  return <span className={`text-sm font-medium ${tone}`}>{value}</span>;
}

function isStatusField(key: string) {
  return key === "status" || key === "employment_status" || key === "certification_status";
}

function displayValue(value: unknown): string {
  if (value == null || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function inputValue(field: ModuleField, value: unknown): string {
  if (value == null) return "";
  if (field.kind === "boolean") {
    if (value === true || value === "true" || value === 1) return "true";
    if (value === false || value === "false" || value === 0) return "false";
    return "";
  }
  return String(value);
}

function recordId(row: Row, idField: string): string | null {
  const value = row[idField];
  if (typeof value === "number" && Number.isInteger(value)) return String(value);
  if (typeof value === "string" && /^\d+$/.test(value)) return value;
  return null;
}

function buildPayload(resource: ModuleDef, values: Record<string, string>): Record<string, unknown> {
  const payload: Record<string, unknown> = {};
  for (const field of formFields(resource)) {
    const raw = (values[field.key] ?? "").trim();
    if (!raw) continue;
    if (field.kind === "integer") payload[field.key] = Number(raw);
    else if (field.kind === "boolean") payload[field.key] = raw === "true";
    else payload[field.key] = raw;
  }
  return payload;
}

function validate(
  resource: ModuleDef,
  fields: ModuleField[],
  values: Record<string, string>,
  creating: boolean,
): string {
  for (const field of fields) {
    const value = (values[field.key] ?? "").trim();
    if (creating && field.required && !value) return `${field.label} is required.`;
    if (!value) continue;
    if (field.kind === "integer" && !/^-?\d+$/.test(value)) {
      return `${field.label} must be a whole number.`;
    }
    if (field.kind === "integer" && field.key.endsWith("_id") && !/^[1-9]\d*$/.test(value)) {
      return `${field.label} must be a positive whole number.`;
    }
    if (field.kind === "boolean" && value !== "true" && value !== "false") {
      return `${field.label} must be yes or no.`;
    }
  }
  if (Object.keys(buildPayload(resource, values)).length === 0) {
    return "Enter at least one field.";
  }
  return "";
}
