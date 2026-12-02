"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import Icon from "@/app/components/ui-icon";
import forms from "@/app/components/forms.module.css";
import { adminRequest } from "../admin-request";
import PostEditor from "./post-editor";
import { previewUrl, type Author, type Category, type Post } from "./post-media";
import styles from "./posts.module.css";

const dateFormat = new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeZone: "Asia/Ho_Chi_Minh" });

export default function PostsWorkspace() {
  const [posts, setPosts] = useState<Post[]>();
  const [categories, setCategories] = useState<Category[]>([]);
  const [authors, setAuthors] = useState<Author[]>([]);
  const [editor, setEditor] = useState<Post | null>();
  const [removing, setRemoving] = useState<Post>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    Promise.all([
      adminRequest("posts", options).then((response) => response.json() as Promise<Post[]>),
      adminRequest("categories", options).then((response) => response.json() as Promise<Category[]>),
      adminRequest("users", options).then((response) => response.json() as Promise<Author[]>),
    ]).then(([rows, categoryRows, authorRows]) => {
      if (controller.signal.aborted) return;
      setPosts(rows);
      setCategories(categoryRows);
      setAuthors(authorRows);
    }).catch((failure: unknown) => {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Không tải được bài viết.");
    });
    return () => controller.abort();
  }, [reload]);

  if (editor !== undefined) {
    return <PostEditor key={editor?.id ?? "new"} post={editor} categories={categories} authors={authors}
      cancel={() => setEditor(undefined)}
      saved={(post) => {
        setPosts((current) => editor ? (current ?? []).map((row) => row.id === post.id ? post : row) : [post, ...(current ?? [])]);
        setEditor(undefined);
        setNotice("Đã lưu bài viết.");
      }} />;
  }

  const categoryNames = new Map(categories.map((category) => [category.id, category.name]));
  const search = query.trim().toLocaleLowerCase("vi");
  const filtered = posts?.filter((post) =>
    (post.title + " " + (categoryNames.get(post.categoryId) ?? "")).toLocaleLowerCase("vi").includes(search),
  );

  async function edit(post: Post) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await adminRequest("posts/" + post.id);
      setEditor(await response.json() as Post);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Không mở được bài viết.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(post: Post) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await adminRequest("posts/" + post.id, { method: "DELETE" });
      setPosts((current) => current?.filter((row) => row.id !== post.id));
      setRemoving(undefined);
      setNotice("Đã xóa bài viết.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Chưa xóa được bài viết.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.workspace} aria-labelledby="posts-title">
      <div className={styles.heading}>
        <h1 id="posts-title">Bài viết</h1>
        <button className={forms.primary} type="button" disabled={!posts || busy}
          onClick={() => { setError(""); setNotice(""); setEditor(null); }}>
          <Icon name="plus" /> Tạo bài viết
        </button>
      </div>
      <label className={forms.field}>
        Tìm bài viết
        <input className={styles.search} type="search" value={query}
          onChange={(event) => setQuery(event.target.value)} placeholder="Tìm theo tiêu đề hoặc danh mục" />
      </label>
      {error && <p className={forms.error} role="alert">{error}</p>}
      {notice && <p className={forms.success} role="status">{notice}</p>}
      {!posts && (error
        ? <button className={forms.secondary} type="button" onClick={() => { setError(""); setReload(reload + 1); }}>Tải lại</button>
        : <p role="status">Đang tải bài viết…</p>)}
      {removing && (
        <div className={forms.card}>
          <p>Xóa bài viết <strong>{removing.title}</strong>?</p>
          <div className={forms.actions}>
            <button className={forms.primary} type="button" disabled={busy} onClick={() => void remove(removing)}>Xác nhận xóa</button>
            <button className={forms.secondary} type="button" disabled={busy} onClick={() => setRemoving(undefined)}>Hủy</button>
          </div>
        </div>
      )}
      {filtered?.length === 0 && <p className={styles.empty}>{search ? "Không có bài viết phù hợp." : "Chưa có bài viết."}</p>}
      {!!filtered?.length && (
        <ul className={styles.list}>
          {filtered.map((post) => {
            const cover = previewUrl(post.thumbnailUrl);
            return (
              <li key={post.id} className={styles.postRow}>
                <div className={styles.thumbnail}>
                  {cover ? <Image src={cover} fill sizes="112px" alt="" unoptimized /> : <Icon name="file" />}
                </div>
                <div className={styles.postDetails}>
                  {categoryNames.has(post.categoryId) && <span className={styles.category}>{categoryNames.get(post.categoryId)}</span>}
                  <h2>{post.title}</h2>
                  <time dateTime={post.publishedAt}>{dateFormat.format(new Date(post.publishedAt))}</time>
                </div>
                <div className={styles.postActions}>
                  <button className={forms.secondary} type="button" disabled={busy} onClick={() => void edit(post)}>Chỉnh sửa</button>
                  <Link className={styles.link} href={"/admin/posts/" + post.id + "/images"}>Thứ tự ảnh</Link>
                  <Link className={styles.link} href={"/admin/posts/" + post.id + "/comments"}>Bình luận</Link>
                  <button className={styles.deleteButton} type="button" disabled={busy} onClick={() => setRemoving(post)}>Xóa</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
