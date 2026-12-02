"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import forms from "@/app/components/forms.module.css";
import { jsonHeaders } from "@/app/session-api";
import { adminRequest } from "./admin-request";
import type { Field, Resource } from "./resources";
import ResourceAsset, { AssetDisplay } from "./resource-asset";
import styles from "./admin.module.css";

type RecordValue = string | number | string[] | null;
type Row = { id: string } & Record<string, RecordValue>;


function fieldValue(field: Field, row: Row | null) {
  if (field.type === "password") return "";
  const value = row?.[field.name];
  if (value === undefined || value === null) return row ? "" : field.initial ?? "";
  return Array.isArray(value) ? value.join("\n") : String(value);
}

function buildBody(form: FormData, fields: readonly Field[], original: Row | null) {
  const body: Record<string, RecordValue> = {};
  for (const field of fields) {
    const raw = String(form.get(field.name) ?? "");
    const value = field.type === "password" ? raw : raw.trim();
    if (original && value === fieldValue(field, original)) continue;
    if (value) {
      body[field.name] = field.type === "number" ? Number(value) : value;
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
          <option value="">{field.name === "authorId" && !row ? "Admin đang đăng nhập" : "— Chọn —"}</option>
          {value && !options.some(([key]) => key === value) && <option value={value}>{value}</option>}
          {options.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      ) : field.type === "textarea" ? (
        <textarea name={field.name} rows={4} defaultValue={value} required={required} maxLength={field.max} />
      ) : (
        <input name={field.name} type={field.type ?? "text"} defaultValue={value} required={required}
          min={field.type === "number" ? field.min : undefined}
          max={field.type === "number" ? field.max : undefined}
          minLength={field.type !== "number" ? field.min : undefined}
          maxLength={field.type !== "number" ? field.max : undefined}
          autoComplete={field.type === "password" ? "new-password" : undefined} />
      )}
    </label>
  );
}

function displayValue(key: string, row: Row, fields: readonly Field[]) {
  const value = row[key];
  if (value === null || value === undefined || value === "") return "—";
  const field = fields.find((entry) => entry.name === key);
  const options = field?.options;
  if (options) return options.find(([id]) => id === value)?.[1] ?? String(value);
  if ((key === "publishedAt" || key === "issuedAt") && typeof value === "string") return value.slice(0, 10);
  return String(value);
}

export default function ResourceManager({ resource, path }: { resource: Resource; path: string }) {
  const search = useSearchParams();
  const selectedFeedback = path === "feedbacks" ? search.get("feedback") : null;
  const [rows, setRows] = useState<Row[]>();
  const [editor, setEditor] = useState<Row | null>();
  const [confirm, setConfirm] = useState<Row>();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const openedFeedback = useRef<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    async function load() {
      try {
        const response = await adminRequest(path, options);
        const records = await response.json() as Row[];
        if (!controller.signal.aborted) {
          setRows(records);
          if (selectedFeedback !== openedFeedback.current) {
            openedFeedback.current = selectedFeedback;
            if (selectedFeedback) setEditor(records.find((record) => record.id === selectedFeedback));
          }
        }
      } catch (failure) {
        if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Không tải được dữ liệu.");
      }
    }
    void load();
    return () => controller.abort();
  }, [path, revision, selectedFeedback]);

  useEffect(() => {
    if (path !== "feedbacks") return;
    const refresh = () => setRevision((value) => value + 1);
    window.addEventListener("feedback-created", refresh);
    return () => window.removeEventListener("feedback-created", refresh);
  }, [path]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (resource.upload && editor === null) {
        const files = data.getAll("images").filter((item): item is File => item instanceof File && item.size > 0);
        if (!files.length || files.length > 10 || files.some((file) => file.size > 2 * 1024 * 1024)) {
          throw new Error("Chọn từ 1 đến 10 ảnh, mỗi ảnh tối đa 2 MB.");
        }
        await adminRequest(path, { method: "POST", headers: { "X-Requested-With": "XMLHttpRequest" }, body: data });
      } else {
        const body = buildBody(data, resource.fields, editor ?? null);
        if (resource.asset) {
          const file = data.get("file");
          const hasFile = file instanceof File && file.size > 0;
          const removing = data.get("removeFile") === "true";
          if (editor && !hasFile && !removing && !Object.keys(body).length) {
            throw new Error("Hãy thay đổi ít nhất một trường hoặc chọn tệp.");
          }
          if (!editor && resource.asset.required && !hasFile) throw new Error("Hãy chọn tệp từ máy.");
          const multipart = new FormData();
          if (hasFile) multipart.append("file", file);
          if (removing) Object.assign(body, { removeFile: true });
          multipart.set("payload", JSON.stringify(body));
          await adminRequest((editor ? path + "/" + editor.id : path) + "/editor", {
            method: editor ? "PATCH" : "POST",
            headers: { "X-Requested-With": "XMLHttpRequest" },
            body: multipart,
          });
        } else {
        if (editor && !Object.keys(body).length) throw new Error("Hãy thay đổi ít nhất một trường.");
        await adminRequest(editor ? path + "/" + editor.id : path, {
          method: editor ? "PATCH" : "POST", headers: jsonHeaders, body: JSON.stringify(body),
        });
        }
      }
      setNotice("Đã lưu.");
      setEditor(undefined);
      setRevision((value) => value + 1);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Chưa lưu được dữ liệu.");
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!confirm) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await adminRequest(path + "/" + confirm.id, { method: "DELETE" });
      setConfirm(undefined);
      if (editor?.id === confirm.id) setEditor(undefined);
      setNotice("Đã xóa.");
      setRevision((value) => value + 1);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Chưa xóa được dữ liệu.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.section}>
      <h1>{resource.title}</h1>
      {resource.allowCreate !== false && <button type="button" className={forms.primary} disabled={busy}
        onClick={() => { setEditor(null); setError(""); setNotice(""); }}>
        {resource.upload ? "Tải ảnh lên" : "Tạo mới"}
      </button>}
      {error && <p className={forms.error} role="alert">{error}</p>}
      {notice && <p className={forms.success} role="status">{notice}</p>}
      {editor !== undefined && (
        <form className={forms.card} onSubmit={save} key={editor?.id ?? "new"}>
          <h2>{editor ? "Chỉnh sửa #" + editor.id : resource.upload ? "Tải ảnh bài viết" : "Tạo mới"}</h2>
          <fieldset className={forms.stack} disabled={busy}>
            {resource.upload && editor === null ? (
              <label className={forms.field}>Ảnh bài viết<input type="file" name="images" accept="image/*" multiple required /></label>
            ) : (
              <div className={forms.grid}>
                {resource.fields.map((field) => <EditorField key={field.name} field={field} row={editor} />)}
              </div>
            )}
            {resource.asset && <ResourceAsset asset={resource.asset}
              value={typeof editor?.[resource.asset.field] === "string" ? String(editor[resource.asset.field]) : null}
              creating={editor === null} />}
            {path === "feedbacks" && Array.isArray(editor?.imageUrls) && editor.imageUrls.length > 0 && (
              <div className={styles.attachments}>
                {editor.imageUrls.map((url, index) => /^\/feedbacks\/\d+\/images\/\d+$/.test(url) && (
                  <a key={url} href={"/api/admin" + url} target="_blank" rel="noreferrer" className={styles.link}>
                    Xem ảnh {index + 1}
                  </a>
                ))}
              </div>
            )}
            <div className={forms.actions}>
              <button type="submit" className={forms.primary}>{busy ? "Đang lưu…" : "Lưu"}</button>
              <button type="button" className={forms.secondary} onClick={() => setEditor(undefined)}>Hủy</button>
            </div>
          </fieldset>
        </form>
      )}
      {confirm && (
        <div className={forms.card} role="alert">
          <p>Xóa mục #{confirm.id}?</p>
          <div className={forms.actions}>
            <button type="button" className={forms.primary} disabled={busy} onClick={remove}>Xác nhận xóa</button>
            <button type="button" className={forms.secondary} disabled={busy} onClick={() => setConfirm(undefined)}>Hủy</button>
          </div>
        </div>
      )}
      {!rows && !error && <p role="status">Đang tải dữ liệu…</p>}
      {rows?.length === 0 && <p>Chưa có dữ liệu.</p>}
      {!!rows?.length && (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead><tr><th scope="col">ID</th>{resource.columns.map(([key, label]) => <th scope="col" key={key}>{label}</th>)}<th scope="col">Thao tác</th></tr></thead>
            <tbody>{rows.map((row) => (
              <tr key={row.id}>
                <td>{row.id}</td>
                {resource.columns.map(([key]) => <td key={key}>
                  {resource.asset?.field === key
                    ? <AssetDisplay asset={resource.asset} value={typeof row[key] === "string" ? row[key] : null} />
                    : displayValue(key, row, resource.fields)}
                </td>)}
                <td className={styles.rowActions}>
                  <div className={forms.actions}>
                    <button type="button" className={forms.secondary} disabled={busy} onClick={() => { setEditor(row); setError(""); }}>Sửa</button>
                    <button type="button" className={forms.secondary} disabled={busy} onClick={() => setConfirm(row)}>Xóa</button>
                  </div>
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}
