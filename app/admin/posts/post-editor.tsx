"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import PostArticle from "@/app/components/post-article";
import Icon from "@/app/components/ui-icon";
import forms from "@/app/components/forms.module.css";
import { showToast } from "@/app/components/toast";
import { adminRequest } from "../admin-request";
import {
  postEditorForm,
  previewUrl,
  startingImages,
  type Author,
  type Category,
  type Post,
} from "./post-media";
import RichTextEditor from "../rich-text-editor";
import styles from "./posts.module.css";

const maxUploadBytes = 2 * 1024 * 1024;
const maxUploads = 10;

export default function PostEditor({
  post,
  categories,
  authors,
  currentAuthor,
  saved,
  cancel,
}: {
  post: Post | null;
  categories: Category[];
  authors: Author[];
  currentAuthor?: string;
  saved: (post: Post) => void;
  cancel: () => void;
}) {
  const [title, setTitle] = useState(post?.title ?? "");
  const [content, setContent] = useState(post?.content ?? "");
  const [categoryId, setCategoryId] = useState(post?.categoryId ?? "");
  const [media, setMedia] = useState(() => startingImages(post));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fileMessage, setFileMessage] = useState("");
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const blobUrls = useRef(new Set<string>());
  const nextKey = useRef(0);
  const categoryName = categories.find((category) => category.id === categoryId)?.name;
  const cover = media.images.find((image) => image.key === media.cover);
  const imageSources = [
    previewUrl(cover?.url ?? null),
    ...media.images.filter((image) => image.inGallery).map((image) => previewUrl(image.url)),
  ];

  useEffect(() => {
    const urls = blobUrls.current;
    return () => {
      for (const url of urls) URL.revokeObjectURL(url);
    };
  }, []);

  function addFiles(files: FileList | null) {
    if (!files || busy) return;
    const images = [...media.images];
    const messages = new Set<string>();
    let count = images.filter((image) => image.file).length;
    for (const file of files) {
      if (
        file.type &&
        file.type !== "application/octet-stream" &&
        !file.type.startsWith("image/")
      ) {
        messages.add(file.name + " chưa phải là tệp ảnh.");
        continue;
      }
      if (!file.size || file.size > maxUploadBytes) {
        messages.add(file.name + " phải là ảnh có dung lượng tối đa 2 MiB.");
        continue;
      }
      if (count >= maxUploads) {
        messages.add("Mỗi lần lưu có thể tải tối đa 10 ảnh mới.");
        break;
      }
      const url = URL.createObjectURL(file);
      blobUrls.current.add(url);
      images.push({
        key: "new-" + nextKey.current++,
        label: file.name,
        url,
        file,
        inGallery: true,
      });
      count++;
    }
    setMedia({
      images,
      cover: media.cover ?? images[media.images.length]?.key ?? null,
    });
    setFileMessage([...messages].join(" "));
  }

  function chooseCover(key: string) {
    setMedia((current) => ({
      cover: key,
      images: current.images.map((image) =>
        image.key === current.cover ? { ...image, inGallery: true } : image,
      ),
    }));
  }

  function removeImage(key: string) {
    const image = media.images.find((item) => item.key === key);
    if (image?.file) {
      URL.revokeObjectURL(image.url);
      blobUrls.current.delete(image.url);
    }
    const images = media.images.filter((item) => item.key !== key);
    setMedia({
      images,
      cover: media.cover === key ? (images[0]?.key ?? null) : media.cover,
    });
    setFileMessage("");
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (!content.trim()) {
      setError("Vui lòng nhập nội dung bài viết.");
      return;
    }
    const data = postEditorForm(
      new FormData(event.currentTarget),
      post,
      media.images,
      media.cover,
    );
    setBusy(true);
    setError("");
    try {
      const response = await adminRequest(
        post ? "posts/" + post.id + "/editor" : "posts/editor",
        {
          method: post ? "PATCH" : "POST",
          headers: { "X-Requested-With": "XMLHttpRequest" },
          body: data,
        },
      );
      saved((await response.json()) as Post);
    } catch (failure) {
      const msg =
        failure instanceof Error ? failure.message : "Chưa lưu được bài viết.";
      setError(msg);
      showToast(msg, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={styles.editor} onSubmit={save}>
      <div className={styles.heading}>
        <div>
          <button
            className={styles.back}
            type="button"
            disabled={busy}
            onClick={cancel}
          >
            ← Danh sách bài viết
          </button>
          <h1>{post ? "Chỉnh sửa bài viết" : "Tạo bài viết"}</h1>
        </div>
        <div className={forms.actions}>
          <button
            type="button"
            className={forms.secondary}
            disabled={busy}
            onClick={cancel}
          >
            Hủy
          </button>
          <button type="submit" className={forms.primary} disabled={busy}>
            {busy ? "Đang lưu…" : "Lưu bài viết"}
          </button>
        </div>
      </div>
      {error && (
        <p className={forms.error} role="alert">
          {error}
        </p>
      )}
      <div className={styles.editorGrid}>
        <fieldset className={styles.editorFields} disabled={busy}>
          <section className={styles.panel} aria-labelledby="post-content">
            <h2 id="post-content">Nội dung</h2>
            <label className={forms.field}>
              Tiêu đề
              <input
                name="title"
                value={title}
                onChange={(event) => setTitle(event.currentTarget.value)}
                maxLength={255}
                required
              />
            </label>
            <div className={forms.grid}>
              <label className={forms.field}>
                Danh mục
                <select
                  name="categoryId"
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.currentTarget.value)}
                  required
                >
                  <option value="">Chọn danh mục</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className={forms.field}>
                Tác giả
                {post ? (
                  <select name="authorId" defaultValue={post.authorId ?? ""}>
                    <option value="">Không gán tác giả</option>
                    {authors.map((author) => (
                      <option key={author.id} value={author.id}>
                        {author.fullName}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    value={currentAuthor ?? "Tài khoản đang đăng nhập"}
                    readOnly
                  />
                )}
              </label>
            </div>
            {!categories.length && (
              <p className={forms.muted}>Tạo danh mục trước khi đăng bài.</p>
            )}
            <input type="hidden" name="content" value={content} />
            <RichTextEditor
              label="Nội dung bài viết"
              placeholder="Nhập nội dung bài viết"
              required
              initialContent={post?.content ?? ""}
              disabled={busy}
              onChange={setContent}
            />
          </section>
          <section className={styles.panel} aria-labelledby="post-images">
            <div className={styles.mediaHeading}>
              <h2 id="post-images">Hình ảnh</h2>
              {media.images.length > 0 && <span>{media.images.length} ảnh</span>}
            </div>
            <input
              ref={input}
              type="file"
              aria-label="Tệp ảnh bài viết"
              accept="image/*"
              multiple
              hidden
              onChange={(event) => {
                addFiles(event.currentTarget.files);
                event.currentTarget.value = "";
              }}
            />
            <button
              className={styles.dropzone}
              type="button"
              data-dragging={dragging}
              onClick={() => input.current?.click()}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                addFiles(event.dataTransfer.files);
              }}
            >
              <span className={styles.dropIcon}>
                <Icon name="plus" />
              </span>
              <strong>Chọn ảnh từ máy</strong>
              <span>Hoặc kéo ảnh vào đây · Tối đa 2 MiB mỗi ảnh</span>
            </button>
            {fileMessage && (
              <p className={forms.error} role="alert">
                {fileMessage}
              </p>
            )}
            {media.images.length > 0 && (
              <ul className={styles.mediaGrid}>
                {media.images.map((image) => {
                  const source = previewUrl(image.url);
                  const isCover = image.key === media.cover;
                  return (
                    <li
                      key={image.key}
                      className={styles.mediaCard}
                      data-cover={isCover}
                    >
                      <div className={styles.mediaPreview}>
                        {source ? (
                          <Image
                            src={source}
                            alt={image.label}
                            fill
                            sizes="200px"
                            unoptimized
                          />
                        ) : (
                          <Icon name="file" />
                        )}
                        {isCover && <span className={styles.cover}>Ảnh bìa</span>}
                      </div>
                      <div className={styles.mediaCaption}>
                        <span title={image.label}>{image.label}</span>
                        <div className={styles.mediaActions}>
                          {!isCover && (
                            <button
                              type="button"
                              onClick={() => chooseCover(image.key)}
                            >
                              Đặt làm ảnh bìa
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label={"Bỏ " + image.label}
                            onClick={() => removeImage(image.key)}
                          >
                            Bỏ ảnh
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </fieldset>
        <section className={styles.articlePreview} aria-labelledby="post-preview">
          <h2 id="post-preview">Xem trước bài viết</h2>
          <div className="news-breadcrumb">
            <span>Trang chủ</span>
            {categoryName && (
              <>
                <span aria-hidden="true">/</span>
                <span>{categoryName}</span>
              </>
            )}
          </div>
          <PostArticle
            title={title.trim() || "Tiêu đề bài viết"}
            content={content || "Nội dung bài viết sẽ hiển thị tại đây."}
            imageSources={imageSources}
            heading="h3"
          />
        </section>
      </div>
    </form>
  );
}
