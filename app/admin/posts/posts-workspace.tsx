"use client";

import Image from "next/image";
import { useContext, useState } from "react";
import Icon from "@/app/components/ui-icon";
import { showToast } from "@/app/components/toast";
import forms from "@/app/components/forms.module.css";
import { adminRequest } from "../admin-request";
import AdminPagination from "../admin-pagination";
import { AdminSessionContext } from "../admin-shell";
import { useAdminList, type AdminPage } from "../use-admin-list";
import PostEditor from "./post-editor";
import {
  previewUrl,
  type Author,
  type Category,
  type Post,
} from "./post-media";
import styles from "./posts.module.css";

const dateFormat = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "medium",
  timeZone: "Asia/Ho_Chi_Minh",
});

export default function PostsWorkspace() {
  const session = useContext(AdminSessionContext);
  const [page, setPage] = useState(1);
  const [editor, setEditor] = useState<{ post: Post; authors: Author[] } | null>();
  const [removing, setRemoving] = useState<Post>();
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [reload, setReload] = useState(0);
  const [reloadOptions, setReloadOptions] = useState(0);

  const params = new URLSearchParams({ page: String(page) });
  const search = query.trim();
  if (search) params.set("q", search);
  const posts = useAdminList<AdminPage<Post>>(
    `posts?${params}`,
    reload,
    "Không tải được bài viết.",
  );
  const categories = useAdminList<Category[]>(
    "categories",
    reloadOptions,
    "Không tải được danh mục.",
  );
  const error = posts.error ?? categories.error;
  const optionsReady = !!categories.data;
  const pagination = posts.data;

  if (editor !== undefined) {
    return (
      <PostEditor
        key={editor?.post.id ?? "new"}
        post={editor?.post ?? null}
        categories={categories.data ?? []}
        authors={editor?.authors ?? []}
        currentAuthor={session?.full_name}
        cancel={() => setEditor(undefined)}
        saved={() => {
          if (editor === null) {
            setPage(1);
            setQuery("");
          }
          setReload((value) => value + 1);
          setEditor(undefined);
          showToast("Đã lưu bài viết.", "success");
        }}
      />
    );
  }

  const categoryNames = new Map(
    categories.data?.map((category) => [category.id, category.name]),
  );

  async function edit(post: Post) {
    setBusy(true);
    try {
      const [postResponse, authorsResponse] = await Promise.all([
        adminRequest("posts/" + post.id),
        adminRequest("users"),
      ]);
      const [postDetails, authors] = await Promise.all([
        postResponse.json() as Promise<Post>,
        authorsResponse.json() as Promise<Author[]>,
      ]);
      setEditor({ post: postDetails, authors });
    } catch (failure) {
      showToast(
        failure instanceof Error ? failure.message : "Không mở được bài viết.",
        "error",
      );
    } finally {
      setBusy(false);
    }
  }

  async function remove(post: Post) {
    setBusy(true);
    try {
      await adminRequest("posts/" + post.id, { method: "DELETE" });
      if (pagination?.items.length === 1)
        setPage(Math.max(1, pagination.page - 1));
      setReload((value) => value + 1);
      setRemoving(undefined);
      showToast("Đã xóa bài viết.", "success");
    } catch (failure) {
      showToast(
        failure instanceof Error ? failure.message : "Chưa xóa được bài viết.",
        "error",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.workspace} aria-labelledby="posts-title">
      <div className={styles.heading}>
        <h1 id="posts-title">Bài viết</h1>
        <button
          className={forms.primary}
          type="button"
          disabled={!optionsReady || busy}
          onClick={() => setEditor(null)}
        >
          <Icon name="plus" /> Tạo bài viết
        </button>
      </div>
      <label className={forms.field}>
        Tìm bài viết
        <input
          className={styles.search}
          type="search"
          value={query}
          maxLength={120}
          disabled={busy || !!removing}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
          placeholder="Tìm theo tiêu đề hoặc danh mục"
        />
      </label>
      {error && (
        <>
          <p className={forms.error} role="alert">
            {error}
          </p>
          <button
            className={forms.secondary}
            type="button"
            onClick={() => {
              if (posts.error) setReload((value) => value + 1);
              if (categories.error) setReloadOptions((value) => value + 1);
            }}
          >
            Tải lại
          </button>
        </>
      )}
      {!pagination && posts.loading && <p role="status">Đang tải bài viết…</p>}
      {removing && (
        <div className={forms.card}>
          <p>
            Xóa bài viết <strong>{removing.title}</strong>?
          </p>
          <div className={forms.actions}>
            <button
              className={forms.primary}
              type="button"
              disabled={busy}
              onClick={() => void remove(removing)}
            >
              Xác nhận xóa
            </button>
            <button
              className={forms.secondary}
              type="button"
              disabled={busy}
              onClick={() => setRemoving(undefined)}
            >
              Hủy
            </button>
          </div>
        </div>
      )}
      {pagination?.items.length === 0 && (
        <p className={styles.empty}>
          {search ? "Không có bài viết phù hợp." : "Chưa có bài viết."}
        </p>
      )}
      {!!pagination?.items.length && (
        <ul className={styles.list}>
          {pagination.items.map((post) => {
            const cover = previewUrl(post.thumbnailUrl);
            return (
              <li key={post.id} className={styles.postRow}>
                <div className={styles.thumbnail}>
                  {cover ? (
                    <Image src={cover} fill sizes="112px" alt="" unoptimized />
                  ) : (
                    <Icon name="file" />
                  )}
                </div>
                <div className={styles.postDetails}>
                  {categoryNames.has(post.categoryId) && (
                    <span className={styles.category}>
                      {categoryNames.get(post.categoryId)}
                    </span>
                  )}
                  <h2>{post.title}</h2>
                  <time dateTime={post.publishedAt}>
                    {dateFormat.format(new Date(post.publishedAt))}
                  </time>
                </div>
                <div className={styles.postActions}>
                  <button
                    className={forms.secondary}
                    type="button"
                    disabled={busy || posts.loading || !optionsReady}
                    onClick={() => void edit(post)}
                  >
                    Chỉnh sửa
                  </button>

                  <button
                    className={styles.deleteButton}
                    type="button"
                    disabled={busy || posts.loading}
                    onClick={() => setRemoving(post)}
                  >
                    Xóa
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {pagination && (
        <AdminPagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          unit="bài viết"
          disabled={busy || posts.loading || !!removing}
          onPageChange={setPage}
        />
      )}
    </section>
  );
}
