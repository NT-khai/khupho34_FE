"use client";

import { useState, type FormEvent } from "react";
import forms from "@/app/components/forms.module.css";
import Icon from "@/app/components/ui-icon";
import { showToast } from "@/app/components/toast";
import { jsonHeaders } from "@/app/session-api";
import { adminRequest } from "./admin-request";
import AdminDialog from "./admin-dialog";
import AdminPagination from "./admin-pagination";
import DeleteConfirmation from "./delete-confirmation";
import PopupNotificationsWorkspace from "./popup-notifications-workspace";
import { bannerStatus, type Field, type Resource } from "./resources";
import ResourceAsset, { AssetDisplay } from "./resource-asset";
import ResolutionsWorkspace from "./resolutions-workspace";
import styles from "./admin.module.css";
import popupStyles from "./popup-notifications.module.css";
import { useAdminList, type AdminPage } from "./use-admin-list";

type RecordValue = string | number | string[] | null;
export type Row = { id: string } & Record<string, RecordValue>;

const dateInputFormat = new Intl.DateTimeFormat("sv-SE", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: "Asia/Ho_Chi_Minh",
});
const dateTimeInputFormat = new Intl.DateTimeFormat("sv-SE", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
  hourCycle: "h23",
});

function fieldValue(field: Field, row: Row | null) {
  if (field.type === "password") return "";
  const value = row?.[field.name];
  if (value === undefined || value === null)
    return row ? "" : (field.initial ?? "");
  if (field.type === "date") {
    const timestamp = typeof value === "string" ? Date.parse(value) : NaN;
    return Number.isFinite(timestamp) ? dateInputFormat.format(timestamp) : "";
  }
  if (field.type === "datetime-local") {
    const timestamp = typeof value === "string" ? Date.parse(value) : NaN;
    return Number.isFinite(timestamp)
      ? dateTimeInputFormat.format(timestamp).replace(" ", "T")
      : "";
  }
  return Array.isArray(value) ? value.join("\n") : String(value);
}

function buildBody(
  form: FormData,
  fields: readonly Field[],
  original: Row | null,
) {
  const body: Record<string, RecordValue> = {};
  for (const field of fields) {
    const raw = String(form.get(field.name) ?? "");
    const value = field.type === "password" ? raw : raw.trim();
    if (original && value === fieldValue(field, original)) continue;
    if (value) {
      body[field.name] =
        field.type === "number"
          ? Number(value)
          : field.type === "datetime-local"
            ? value + "+07:00"
            : value;
    } else if (original && field.nullable) {
      body[field.name] = null;
    }
  }
  return body;
}

function EditorField({ field, row }: { field: Field; row: Row | null }) {
  const options = field.options;
  const value = fieldValue(field, row);
  const required = field.required && (!row || field.type !== "password");
  return (
    <label className={forms.field}>
      {field.label}
      {options ? (
        <select name={field.name} defaultValue={value} required={required}>
          <option value="">— Chọn —</option>
          {value && !options.some(([key]) => key === value) && (
            <option value={value}>{value}</option>
          )}
          {options.map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      ) : field.type === "textarea" ? (
        <textarea
          name={field.name}
          rows={4}
          defaultValue={value}
          required={required}
          maxLength={field.max}
        />
      ) : (
        <input
          name={field.name}
          type={field.type ?? "text"}
          defaultValue={value}
          required={required}
          min={field.type === "number" ? field.min : undefined}
          max={field.type === "number" ? field.max : undefined}
          minLength={field.type !== "number" ? field.min : undefined}
          maxLength={field.type !== "number" ? field.max : undefined}
          autoComplete={field.type === "password" ? "new-password" : undefined}
        />
      )}
    </label>
  );
}

function displayValue(key: string, row: Row, fields: readonly Field[]) {
  const value = row[key];
  if (value === null || value === undefined || value === "") return "—";
  const field = fields.find((entry) => entry.name === key);
  const options = field?.options;
  if (options)
    return options.find(([id]) => id === value)?.[1] ?? String(value);
  if (field?.type === "datetime-local")
    return fieldValue(field, row).replace("T", " ");
  if (
    (key === "publishedAt" || key === "issuedAt") &&
    typeof value === "string"
  )
    return value.slice(0, 10);
  return String(value);
}

export default function ResourceManager({
  resource,
  path,
}: {
  resource: Resource;
  path: string;
}) {
  const [page, setPage] = useState(1);
  const [editor, setEditor] = useState<Row | null>();
  const [editorError, setEditorError] = useState("");
  const [confirm, setConfirm] = useState<Row>();
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const { data, error, loading } = useAdminList<Row[] | AdminPage<Row>>(
    resource.paginated ? `${path}?page=${page}` : path,
    revision,
    "Không tải được dữ liệu.",
  );
  const pagination = Array.isArray(data) ? undefined : data;
  const rows = Array.isArray(data) ? data : pagination?.items;
  const banners = path === "banners";
  const resolutions = path === "resolutions";
  const users = path === "users";
  const editingUser = users && !!editor;
  const popups = path === "popup-notifications";
  const editorInDialog = editor !== undefined && (editingUser || popups);
  const confirmName = confirm?.name ?? confirm?.fullName;
  const pageControls = pagination && (
    <AdminPagination
      page={pagination.page}
      totalPages={pagination.totalPages}
      total={pagination.total}
      unit={
        users
          ? "người dùng"
          : resolutions
            ? "nghị quyết"
            : popups
              ? "popup"
              : "mục"
      }
      disabled={busy || loading || !!confirm}
      onPageChange={setPage}
    />
  );

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setEditorError("");
    setBusy(true);
    try {
      if (resource.upload && editor === null) {
        const files = data
          .getAll("images")
          .filter(
            (item): item is File => item instanceof File && item.size > 0,
          );
        if (
          !files.length ||
          files.length > 10 ||
          files.some((file) => file.size > 2 * 1024 * 1024)
        ) {
          throw new Error("Chọn từ 1 đến 10 ảnh, mỗi ảnh tối đa 2 MB.");
        }
        await adminRequest(path, {
          method: "POST",
          headers: { "X-Requested-With": "XMLHttpRequest" },
          body: data,
        });
      } else {
        const body = buildBody(data, resource.fields, editor ?? null);
        if (popups && ("startAt" in body || "endAt" in body)) {
          body.startAt ??= editor?.startAt ?? null;
          if (!("endAt" in body)) body.endAt = editor?.endAt ?? null;
          if (
            body.endAt &&
            Date.parse(String(body.endAt)) <= Date.parse(String(body.startAt))
          ) {
            throw new Error("Thời gian kết thúc phải sau thời gian bắt đầu.");
          }
        }
        if (resource.asset) {
          const file = data.get("file");
          const hasFile = file instanceof File && file.size > 0;
          const removing = data.get("removeFile") === "true";
          if (editor && !hasFile && !removing && !Object.keys(body).length) {
            throw new Error("Hãy thay đổi ít nhất một trường hoặc chọn tệp.");
          }
          if (!editor && resource.asset.required && !hasFile)
            throw new Error("Hãy chọn tệp từ máy.");
          const multipart = new FormData();
          if (hasFile) multipart.append("file", file);
          if (removing) Object.assign(body, { removeFile: true });
          multipart.set("payload", JSON.stringify(body));
          await adminRequest(
            (editor ? path + "/" + editor.id : path) + "/editor",
            {
              method: editor ? "PATCH" : "POST",
              headers: { "X-Requested-With": "XMLHttpRequest" },
              body: multipart,
            },
          );
        } else {
          if (editor && !Object.keys(body).length)
            throw new Error("Hãy thay đổi ít nhất một trường.");
          await adminRequest(editor ? path + "/" + editor.id : path, {
            method: editor ? "PATCH" : "POST",
            headers: jsonHeaders,
            body: JSON.stringify(body),
          });
        }
      }
      showToast("Đã lưu.", "success");
      setEditor(undefined);
      setRevision((value) => value + 1);
    } catch (failure) {
      const message =
        failure instanceof Error ? failure.message : "Chưa lưu được dữ liệu.";
      if (editorInDialog) setEditorError(message);
      else showToast(message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function updateBannerStatus(row: Row, status: string) {
    if (status === row.status || busy || loading || confirm) return;
    setBusy(true);
    try {
      await adminRequest(path + "/" + row.id, {
        method: "PATCH",
        headers: jsonHeaders,
        body: JSON.stringify({ status }),
      });
      setRevision((value) => value + 1);
      showToast("Đã cập nhật trạng thái banner.", "success");
    } catch (failure) {
      showToast(
        failure instanceof Error
          ? failure.message
          : "Chưa cập nhật được trạng thái banner.",
        "error",
      );
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirm) return;
    await adminRequest(path + "/" + confirm.id, { method: "DELETE" });
    setConfirm(undefined);
    if (editor?.id === confirm.id) setEditor(undefined);
    if (pagination && rows?.length === 1)
      setPage(Math.max(1, pagination.page - 1));
    showToast("Đã xóa.", "success");
    setRevision((value) => value + 1);
  }

  const editorForm = editor !== undefined && (
    <form
      className={popups ? `${forms.card} ${popupStyles.editor}` : forms.card}
      onSubmit={save}
      key={editor?.id ?? "new"}
    >
      <h2 id={editorInDialog ? "resource-editor-title" : undefined}>
        {popups
          ? editor
            ? "Chỉnh sửa popup"
            : "Tạo popup"
          : editingUser
            ? "Chỉnh sửa người dùng"
            : editor
              ? "Chỉnh sửa"
              : resource.upload
                ? "Tải ảnh bài viết"
                : "Tạo mới"}
      </h2>
      {editorInDialog && editorError && (
        <p className={forms.error} role="alert">
          {editorError}
        </p>
      )}
      <fieldset className={forms.stack} disabled={busy}>
        {resource.upload && editor === null ? (
          <label className={forms.field}>
            Ảnh bài viết
            <input
              type="file"
              name="images"
              accept="image/*"
              multiple
              required
            />
          </label>
        ) : (
          <div className={forms.grid}>
            {resource.fields.map((field) => (
              <EditorField key={field.name} field={field} row={editor} />
            ))}
          </div>
        )}
        {resource.asset && (
          <ResourceAsset
            asset={resource.asset}
            value={
              typeof editor?.[resource.asset.field] === "string"
                ? String(editor[resource.asset.field])
                : null
            }
            creating={editor === null}
          />
        )}
        <div className={forms.actions}>
          <button type="submit" className={forms.primary}>
            {busy ? "Đang lưu…" : "Lưu"}
          </button>
          <button
            type="button"
            className={forms.secondary}
            onClick={() => setEditor(undefined)}
          >
            Hủy
          </button>
        </div>
      </fieldset>
    </form>
  );

  return (
    <section className={styles.section}>
      {popups ? (
        <header className={popupStyles.header}>
          <div>
            <h1>{resource.title}</h1>
            <p>Quản lý nội dung hiển thị khi khách mở website.</p>
          </div>
          <button
            type="button"
            className={forms.primary}
            aria-haspopup="dialog"
            disabled={busy}
            onClick={() => {
              setEditorError("");
              setEditor(null);
            }}
          >
            <Icon name="plus" /> Tạo popup
          </button>
        </header>
      ) : (
        <h1>{resource.title}</h1>
      )}
      {!popups && resource.allowCreate !== false && (
        <button
          type="button"
          className={forms.primary}
          disabled={busy}
          onClick={() => setEditor(null)}
        >
          {resource.upload ? "Tải ảnh lên" : "Tạo mới"}
        </button>
      )}
      {error && (
        <p className={forms.error} role="alert">
          {error}
        </p>
      )}
      {editorInDialog ? (
        <AdminDialog
          labelledBy="resource-editor-title"
          busy={busy}
          onDismiss={() => setEditor(undefined)}
        >
          {editorForm}
        </AdminDialog>
      ) : (
        editorForm
      )}
      {confirm && (
        <DeleteConfirmation
          message={
            resolutions
              ? `Xóa nghị quyết “${confirm.title}”?`
              : popups
                ? `Xóa popup “${confirm.title}”?`
                : banners
                  ? "Xóa banner đã chọn?"
                  : confirmName
                    ? `Xóa mục “${confirmName}”?`
                    : "Xóa mục đã chọn?"
          }
          onConfirm={remove}
          onDismiss={() => setConfirm(undefined)}
        />
      )}
      {!rows && loading && <p role="status">Đang tải dữ liệu…</p>}
      {rows?.length === 0 &&
        (popups ? (
          <div className={popupStyles.empty}>
            <Icon name="bell" />
            <p>Chưa có thông báo popup.</p>
          </div>
        ) : (
          <p>Chưa có dữ liệu.</p>
        ))}
      {!!rows?.length &&
        (resolutions ? (
          <ResolutionsWorkspace
            rows={rows}
            disabled={busy || loading}
            pagination={pageControls}
            onEdit={setEditor}
            onRemove={setConfirm}
          />
        ) : popups ? (
          <PopupNotificationsWorkspace
            rows={rows}
            disabled={busy || loading}
            onEdit={(row) => {
              setEditorError("");
              setEditor(row);
            }}
            onRemove={setConfirm}
          />
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  {resource.columns.map(([key, label]) => (
                    <th scope="col" key={key}>
                      {label}
                    </th>
                  ))}
                  <th scope="col">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    {resource.columns.map(([key]) => (
                      <td key={key}>
                        {banners && key === "status" ? (
                          <select
                            aria-label="Trạng thái banner"
                            className={styles.statusSelect}
                            data-status={row.status}
                            value={String(row.status)}
                            disabled={busy || loading || !!confirm}
                            onChange={(event) =>
                              void updateBannerStatus(row, event.target.value)
                            }
                          >
                            {bannerStatus.map(([value, label]) => (
                              <option key={value} value={value}>
                                {label}
                              </option>
                            ))}
                          </select>
                        ) : resource.asset?.field === key ? (
                          <AssetDisplay
                            asset={resource.asset}
                            value={
                              typeof row[key] === "string" ? row[key] : null
                            }
                          />
                        ) : (
                          displayValue(key, row, resource.fields)
                        )}
                      </td>
                    ))}
                    <td className={banners ? undefined : styles.rowActions}>
                      <div className={forms.actions}>
                        {!banners && (
                          <button
                            type="button"
                            className={forms.secondary}
                            aria-haspopup={users ? "dialog" : undefined}
                            disabled={busy || loading}
                            onClick={() => {
                              setEditorError("");
                              setEditor(row);
                            }}
                          >
                            Sửa
                          </button>
                        )}
                        <button
                          type="button"
                          className={forms.secondary}
                          aria-haspopup="dialog"
                          disabled={busy || loading}
                          onClick={() => setConfirm(row)}
                        >
                          Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      {!resolutions && pageControls}
    </section>
  );
}
