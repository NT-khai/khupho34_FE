"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import forms from "@/app/components/forms.module.css";
import { adminLoginHref, jsonHeaders, withSession } from "@/app/session-api";
import type { Field, Resource } from "./resources";
import styles from "./admin.module.css";

type RecordValue = string | number | string[] | null;
type Row = { id: string } & Record<string, RecordValue>;
type LookupOptions = Partial<Record<"categories" | "users", [string, string][]>>;

async function adminRequest(path: string, options?: RequestInit) {
  const response = await withSession("/api/admin/" + path, options);
  if (response.status === 401 || response.status === 403) {
    if (!options?.signal?.aborted) window.location.assign(adminLoginHref(window.location.pathname, response.status === 403));
    throw new Error("Phiên quản trị đã hết hiệu lực.");
  }
  if (!response.ok) {
    const messages: Record<number, string> = {
      400: "Dữ liệu chưa hợp lệ. Hãy kiểm tra các trường đã nhập.",
      404: "Không tìm thấy dữ liệu.",
      409: "Dữ liệu bị trùng hoặc đang được mục khác sử dụng.",
      413: "Ảnh tải lên vượt quá 2 MB.",
      415: "Định dạng tệp chưa được hỗ trợ.",
      429: "Quá nhiều yêu cầu. Vui lòng thử lại sau.",
    };
    throw new Error(messages[response.status] ?? "Chưa xử lý được yêu cầu.");
  }
  return response;
}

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
    if (field.type === "lines") {
      if (value || original) body[field.name] = value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    } else if (value) {
      body[field.name] = field.type === "number" ? Number(value) : value;
    } else if (original && field.nullable) {
      body[field.name] = null;
    }
  }
  return body;
}

function EditorField({ field, row, lookups }: { field: Field; row: Row | null; lookups: LookupOptions }) {
  const options = field.lookup ? lookups[field.lookup] ?? [] : field.options;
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
      ) : field.type === "textarea" || field.type === "lines" ? (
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

function displayValue(key: string, row: Row, fields: readonly Field[], lookups: LookupOptions) {
  const value = row[key];
  if (value === null || value === undefined || value === "") return "—";
  const field = fields.find((entry) => entry.name === key);
  const options = field?.lookup ? lookups[field.lookup] : field?.options;
  if (options) return options.find(([id]) => id === value)?.[1] ?? String(value);
  if ((key === "publishedAt" || key === "issuedAt") && typeof value === "string") return value.slice(0, 10);
  return String(value);
}

export default function ResourceManager({ resource, path }: { resource: Resource; path: string }) {
  const [rows, setRows] = useState<Row[]>();
  const [lookups, setLookups] = useState<LookupOptions>({});
  const [editor, setEditor] = useState<Row | null>();
  const [confirm, setConfirm] = useState<Row>();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    async function load() {
      try {
        const [response, ...references] = await Promise.all([
          adminRequest(path, options),
          ...(path === "posts" ? [adminRequest("categories", options), adminRequest("users", options)] : []),
        ]);
        const records = await response.json() as Row[];
        if (path === "posts") {
          const [categories, users] = await Promise.all(references.map(async (result) => await result.json() as Row[]));
          setLookups({
            categories: categories.map((item) => [item.id, String(item.name)]),
            users: users.map((item) => [item.id, String(item.fullName)]),
          });
        }
        if (!controller.signal.aborted) setRows(records);
      } catch (failure) {
        if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Không tải được dữ liệu.");
      }
    }
    void load();
    return () => controller.abort();
  }, [path, revision]);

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
        if (editor && !Object.keys(body).length) throw new Error("Hãy thay đổi ít nhất một trường.");
        await adminRequest(editor ? path + "/" + editor.id : path, {
          method: editor ? "PATCH" : "POST", headers: jsonHeaders, body: JSON.stringify(body),
        });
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
      <button type="button" className={forms.primary} disabled={busy}
        onClick={() => { setEditor(null); setError(""); setNotice(""); }}>
        {resource.upload ? "Tải ảnh lên" : "Tạo mới"}
      </button>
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
                {resource.fields.map((field) => <EditorField key={field.name} field={field} row={editor} lookups={lookups} />)}
              </div>
            )}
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
                {resource.columns.map(([key]) => <td key={key}>{displayValue(key, row, resource.fields, lookups)}</td>)}
                <td className={styles.rowActions}>
                  <div className={forms.actions}>
                    <button type="button" className={forms.secondary} disabled={busy} onClick={() => { setEditor(row); setError(""); }}>Sửa</button>
                    <button type="button" className={forms.secondary} disabled={busy} onClick={() => setConfirm(row)}>Xóa</button>
                    {path === "posts" && <>
                      <Link className={styles.link} href={"/admin/posts/" + row.id + "/images"}>Ảnh</Link>
                      <Link className={styles.link} href={"/admin/posts/" + row.id + "/comments"}>Bình luận</Link>
                    </>}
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
