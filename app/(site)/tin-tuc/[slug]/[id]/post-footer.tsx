"use client";

import { useEffect, useState, type FormEvent } from "react";
import forms from "@/app/components/forms.module.css";
import { showToast } from "@/app/components/toast";
import Icon from "@/app/components/ui-icon";
import { useStoredIds, writeStoredIds } from "@/app/components/use-stored-ids";
import type { PublicComment } from "@/app/news-api";

const storageKey = "khupho-liked-posts";

const dateTimeFormat = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
});

export default function PostFooter({
  postId,
  createdAt,
  initialLikesCount,
  initialComments,
  initialCommentsCount,
}: {
  postId: string;
  createdAt: string;
  initialLikesCount: number;
  initialComments?: PublicComment[];
  initialCommentsCount?: number;
}) {
  const [likesCount, setLikesCount] = useState(initialLikesCount);
  const [liking, setLiking] = useState(false);
  const likedIds = useStoredIds(storageKey);
  const liked = likedIds.includes(postId);

  const [comments, setComments] = useState<PublicComment[]>(initialComments ?? []);
  const [commentCount, setCommentCount] = useState(
    initialComments ? initialComments.length : (initialCommentsCount ?? 0),
  );
  const [loadingComments, setLoadingComments] = useState(initialComments === undefined);

  const [commentModalOpen, setCommentModalOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [commentError, setCommentError] = useState("");

  useEffect(() => {
    if (initialComments !== undefined) return;
    let active = true;
    fetch(`/api/public/news/posts/${encodeURIComponent(postId)}/comments`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((list: PublicComment[] | null) => {
        if (active && Array.isArray(list)) {
          setComments(list);
          setCommentCount(list.length);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoadingComments(false);
      });
    return () => {
      active = false;
    };
  }, [postId, initialComments]);

  async function toggleLike() {
    if (liking) return;
    const nextLiked = !liked;
    const nextSet = new Set(likedIds);
    if (nextLiked) nextSet.add(postId);
    else nextSet.delete(postId);
    writeStoredIds(storageKey, nextSet);

    setLikesCount((count) => Math.max(0, count + (nextLiked ? 1 : -1)));
    setLiking(true);

    try {
      const response = await fetch(`/api/public/news/posts/${encodeURIComponent(postId)}/like`, {
        method: nextLiked ? "POST" : "DELETE",
      });
      if (response.ok) {
        const data = (await response.json()) as { likesCount: number };
        setLikesCount(data.likesCount);
      } else {
        writeStoredIds(storageKey, likedIds);
        setLikesCount((count) => Math.max(0, count + (nextLiked ? -1 : 1)));
      }
    } catch {
      writeStoredIds(storageKey, likedIds);
      setLikesCount((count) => Math.max(0, count + (nextLiked ? -1 : 1)));
    } finally {
      setLiking(false);
    }
  }

  function openCommentModal() {
    setCommentError("");
    setCommentModalOpen(true);
  }

  function closeCommentModal() {
    if (submitting) return;
    setCommentError("");
    setCommentModalOpen(false);
  }

  async function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setCommentError("");
    try {
      const response = await fetch(
        `/api/public/news/posts/${encodeURIComponent(postId)}/comments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fullName, phone, content }),
        },
      );
      if (!response.ok) {
        const messages: Record<number, string> = {
          400: "Vui lòng kiểm tra họ tên, số điện thoại Việt Nam và nội dung bình luận.",
          409: "Bạn vừa gửi bình luận tương tự gần đây.",
          429: "Bạn gửi bình luận quá nhanh. Vui lòng thử lại sau ít phút.",
        };
        setCommentError(messages[response.status] ?? "Chưa gửi được bình luận. Vui lòng thử lại.");
        return;
      }
      const created = (await response.json()) as PublicComment;
      setComments((prev) => [created, ...prev]);
      setCommentCount((c) => c + 1);
      setFullName("");
      setPhone("");
      setContent("");
      setCommentError("");
      setCommentModalOpen(false);
      showToast("Đã đăng bình luận của bạn.", "success");
    } catch {
      setCommentError("Không kết nối được với máy chủ. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <footer className="post-footer">
      <div className="post-footer-bar">
        <span className="post-meta-time">
          <Icon name="clock" />
          <span>
            Phát hành lúc{" "}
            <time dateTime={createdAt}>{dateTimeFormat.format(new Date(createdAt))}</time>
          </span>
        </span>
        <div className="post-footer-actions">
          <button
            type="button"
            className="post-action-btn"
            onClick={openCommentModal}
          >
            <Icon name="chat" />
            <span>Bình luận ({commentCount})</span>
          </button>
          <button
            type="button"
            className="like-button"
            data-liked={liked}
            aria-pressed={liked}
            aria-label={`Thích bài viết (${likesCount} lượt thích)`}
            disabled={liking}
            onClick={() => void toggleLike()}
          >
            <Icon name="like" filled={liked} />
            <span>{likesCount}</span>
          </button>
        </div>
      </div>

      <section id="binh-luan" className="post-comments-section" aria-label="Bình luận bài viết">
        <div className="post-comments-header">
          <h3 className="post-comments-heading">Bình luận ({commentCount})</h3>
          <button
            type="button"
            className="post-write-comment-btn"
            onClick={openCommentModal}
          >
            <Icon name="chat" />
            <span>Viết bình luận</span>
          </button>
        </div>

        {loadingComments ? (
          <p className={forms.muted}>Đang tải bình luận…</p>
        ) : comments.length > 0 ? (
          <ul className="post-comments-list">
            {comments.map((comment) => (
              <li key={comment.id} className="post-comment-item">
                <div className="post-comment-meta">
                  <strong>{comment.fullName}</strong>
                  <time dateTime={comment.createdAt}>
                    {dateTimeFormat.format(new Date(comment.createdAt))}
                  </time>
                </div>
                <p className="post-comment-content">{comment.content}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className={forms.muted}>Chưa có bình luận nào.</p>
        )}
      </section>

      {commentModalOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`comment-modal-title-${postId}`}
          onClick={(event) => {
            if (event.target === event.currentTarget) closeCommentModal();
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") closeCommentModal();
          }}
        >
          <div className="modal-card comment-modal">
            <header className="modal-header">
              <h3 id={`comment-modal-title-${postId}`}>Viết bình luận</h3>
              <button
                type="button"
                className="modal-close-btn"
                aria-label="Đóng hộp thoại bình luận"
                disabled={submitting}
                onClick={closeCommentModal}
              >
                <Icon name="close" />
              </button>
            </header>
            <form className="post-comment-form" onSubmit={submitComment}>
              <div className={forms.grid}>
                <label className={forms.field}>
                  Họ và tên
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    maxLength={150}
                    required
                    autoFocus
                    disabled={submitting}
                  />
                </label>
                <label className={forms.field}>
                  Số điện thoại
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    maxLength={40}
                    required
                    disabled={submitting}
                  />
                </label>
              </div>
              <label className={forms.field}>
                Nội dung bình luận
                <textarea
                  rows={4}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  maxLength={16000}
                  required
                  disabled={submitting}
                />
              </label>
              {commentError && (
                <p className={forms.error} role="alert">
                  {commentError}
                </p>
              )}
              <div className="comment-modal-actions">
                <button
                  type="button"
                  className={forms.secondary}
                  disabled={submitting}
                  onClick={closeCommentModal}
                >
                  Hủy
                </button>
                <button type="submit" className={forms.primary} disabled={submitting}>
                  {submitting ? "Đang gửi…" : "Gửi bình luận"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </footer>
  );
}
