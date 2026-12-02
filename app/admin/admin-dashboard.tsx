"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import forms from "@/app/components/forms.module.css";
import Icon from "@/app/components/ui-icon";
import { adminRequest } from "./admin-request";
import styles from "./dashboard.module.css";

type DashboardOverview = {
  generatedAt: string;
  activeUsers: {
    total: number;
    publicVisitors: number;
    adminOnline: number;
  };
  summary: {
    posts: {
      total: number;
      totalLikes: number;
      totalComments: number;
      publishedLast7Days: number;
    };
    resolutions: {
      total: number;
      totalLikes: number;
    };
    feedbacks: {
      total: number;
      pending: number;
      processing: number;
      resolved: number;
      unresolved: number;
    };
    categories: { total: number };
    banners: { total: number; active: number };
    users: { total: number; admins: number; members: number };
  };
  dailyActivity: {
    date: string;
    label: string;
    posts: number;
    comments: number;
    feedbacks: number;
  }[];
  engagementByCategory: {
    name: string;
    slug: string;
    postsCount: number;
    likesCount: number;
    commentsCount: number;
  }[];
  topPosts: {
    id: string;
    title: string;
    categoryName: string;
    likesCount: number;
    commentsCount: number;
    publishedAt: string;
  }[];
  feedbackLists: {
    unresolved: FeedbackSummaryItem[];
    resolved: FeedbackSummaryItem[];
  };
  recentActivities: {
    id: string;
    type: "post" | "comment" | "feedback" | "resolution";
    title: string;
    subtitle: string;
    timestamp: string;
    href: string;
  }[];
};

type FeedbackSummaryItem = {
  id: string;
  title: string;
  senderName: string;
  location: string;
  status: "PENDING" | "PROCESSING" | "RESOLVED";
  timestamp: string;
};

const dateTimeFormat = new Intl.DateTimeFormat("vi-VN", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "Asia/Ho_Chi_Minh",
});

const statusLabels: Record<FeedbackSummaryItem["status"], string> = {
  PENDING: "Chờ xử lý",
  PROCESSING: "Đang xử lý",
  RESOLVED: "Đã giải quyết",
};

const activityTypeLabels: Record<
  DashboardOverview["recentActivities"][number]["type"],
  string
> = {
  post: "Bài viết",
  comment: "Bình luận",
  feedback: "Phản ánh",
  resolution: "Nghị quyết",
};

function ActivityBarChart({
  days,
}: {
  days: DashboardOverview["dailyActivity"];
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const maxVal = Math.max(
    1,
    ...days.flatMap((d) => [d.posts, d.comments, d.feedbacks]),
  );
  const chartHeight = 160;
  const chartTop = 16;
  const chartBottom = chartTop + chartHeight;
  const groupWidth = 68;
  const startX = 36;
  const width = startX + days.length * groupWidth + 12;

  return (
    <div className={styles.barChartWrap}>
      <svg
        viewBox={`0 0 ${width} ${chartBottom + 28}`}
        className={styles.barSvg}
        role="img"
        aria-label="Biểu đồ hoạt động 7 ngày gần nhất"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = chartBottom - ratio * chartHeight;
          const tick = Math.round(ratio * maxVal);
          return (
            <g key={ratio}>
              <line
                x1={startX - 6}
                y1={y}
                x2={width - 8}
                y2={y}
                className={styles.gridLine}
              />
              <text
                x={startX - 10}
                y={y + 4}
                textAnchor="end"
                className={styles.axisLabel}
              >
                {tick}
              </text>
            </g>
          );
        })}

        {days.map((day, idx) => {
          const gx = startX + idx * groupWidth + 10;
          const barW = 12;
          const gap = 4;
          const bars = [
            { value: day.posts, color: "#871f30" },
            { value: day.comments, color: "#d99b26" },
            { value: day.feedbacks, color: "#2563eb" },
          ];
          return (
            <g
              key={day.date}
              onMouseEnter={() => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
              style={{ cursor: "pointer" }}
            >
              <rect
                x={gx - 6}
                y={chartTop}
                width={barW * 3 + gap * 2 + 12}
                height={chartHeight}
                rx={6}
                fill={hovered === idx ? "currentColor" : "transparent"}
                opacity={hovered === idx ? 0.05 : 0}
              />
              {bars.map((bar, bIdx) => {
                const h = Math.max(
                  bar.value > 0 ? 4 : 0,
                  (bar.value / maxVal) * chartHeight,
                );
                const x = gx + bIdx * (barW + gap);
                const y = chartBottom - h;
                return (
                  <rect
                    key={bIdx}
                    x={x}
                    y={y}
                    width={barW}
                    height={h}
                    rx={3}
                    fill={bar.color}
                  />
                );
              })}
              <text
                x={gx + (barW * 3 + gap * 2) / 2}
                y={chartBottom + 18}
                textAnchor="middle"
                className={styles.axisLabel}
              >
                {day.label}
              </text>
            </g>
          );
        })}
      </svg>
      <p className={styles.barHoverNote}>
        {hovered !== null && days[hovered]
          ? `Ngày ${days[hovered].label}: ${days[hovered].posts} bài viết · ${days[hovered].comments} bình luận · ${days[hovered].feedbacks} phản ánh`
          : "Di chuột vào từng ngày để xem chi tiết số lượng hoạt động."}
      </p>
    </div>
  );
}

function FeedbackDonutChart({
  pending,
  processing,
  resolved,
}: {
  pending: number;
  processing: number;
  resolved: number;
}) {
  const total = pending + processing + resolved;
  const resolvedRate = total > 0 ? Math.round((resolved / total) * 100) : 0;
  const radius = 58;
  const circumference = 2 * Math.PI * radius;

  const segments = [
    { label: "Đã giải quyết", count: resolved, color: "#218358" },
    { label: "Đang xử lý", count: processing, color: "#d99b26" },
    { label: "Chờ xử lý", count: pending, color: "#b92b3b" },
  ];

  let accumulated = 0;

  return (
    <div className={styles.donutLayout}>
      <div className={styles.donutWrap}>
        <svg width="164" height="164" viewBox="0 0 164 164" aria-hidden="true">
          <circle
            cx="82"
            cy="82"
            r={radius}
            fill="none"
            stroke="var(--line)"
            strokeWidth="22"
          />
          {total > 0 &&
            segments.map((seg) => {
              if (seg.count === 0) return null;
              const length = (seg.count / total) * circumference;
              const offset = -accumulated;
              accumulated += length;
              return (
                <circle
                  key={seg.label}
                  cx="82"
                  cy="82"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth="22"
                  strokeDasharray={`${length} ${circumference - length}`}
                  strokeDashoffset={offset}
                  transform="rotate(-90 82 82)"
                />
              );
            })}
        </svg>
        <div className={styles.donutCenter}>
          <strong>{total > 0 ? `${resolvedRate}%` : "—"}</strong>
          <small>Đã giải quyết</small>
        </div>
      </div>

      <ul className={styles.donutLegend}>
        {segments.map((seg) => (
          <li key={seg.label}>
            <span className={styles.donutLegendLabel}>
              <span
                className={styles.swatch}
                style={{ background: seg.color }}
              />
              <span>{seg.label}</span>
            </span>
            <strong>{seg.count}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AdminDashboard() {
  const [data, setData] = useState<DashboardOverview>();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [feedbackTab, setFeedbackTab] = useState<"unresolved" | "resolved">(
    "unresolved",
  );

  const fetchDashboard = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await adminRequest("dashboard", {
        signal,
        cache: "no-store",
      });
      const payload = (await response.json()) as DashboardOverview;
      if (!signal?.aborted) {
        setData(payload);
        setError("");
      }
    } catch (failure) {
      if (!signal?.aborted) {
        setError(
          failure instanceof Error
            ? failure.message
            : "Chưa tải được dữ liệu tổng quan.",
        );
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  const handleManualRefresh = useCallback(() => {
    setRefreshing(true);
    void fetchDashboard();
  }, [fetchDashboard]);

  useEffect(() => {
    const controller = new AbortController();
    const initialTimer = setTimeout(() => {
      void fetchDashboard(controller.signal);
    }, 0);

    const interval = setInterval(() => {
      void fetchDashboard(controller.signal);
    }, 15_000);

    const onFeedbackCreated = () => {
      void fetchDashboard(controller.signal);
    };
    window.addEventListener("feedback-created", onFeedbackCreated);

    return () => {
      clearTimeout(initialTimer);
      controller.abort();
      clearInterval(interval);
      window.removeEventListener("feedback-created", onFeedbackCreated);
    };
  }, [fetchDashboard]);

  if (loading && !data) {
    return (
      <section className={styles.dashboard} aria-labelledby="overview">
        <h1 id="overview">Tổng quan quản trị</h1>
        <p role="status">Đang tải số liệu thống kê…</p>
      </section>
    );
  }

  if (error && !data) {
    return (
      <section className={styles.dashboard} aria-labelledby="overview">
        <h1 id="overview">Tổng quan quản trị</h1>
        <p className={forms.error} role="alert">
          {error}
        </p>
        <button
          type="button"
          className={styles.refreshBtn}
          onClick={handleManualRefresh}
        >
          <Icon name="refresh" /> Thử lại
        </button>
      </section>
    );
  }

  if (!data) return null;

  const {
    activeUsers,
    summary,
    dailyActivity,
    engagementByCategory,
    topPosts,
    feedbackLists,
    recentActivities,
  } = data;
  const totalEngagement =
    summary.posts.totalLikes + summary.posts.totalComments;
  const resolvedRate =
    summary.feedbacks.total > 0
      ? Math.round((summary.feedbacks.resolved / summary.feedbacks.total) * 100)
      : 0;
  const maxCategoryEngagement = Math.max(
    1,
    ...engagementByCategory.map((c) => c.likesCount + c.commentsCount),
  );
  const shownFeedbacks =
    feedbackTab === "unresolved"
      ? feedbackLists.unresolved
      : feedbackLists.resolved;

  return (
    <section className={styles.dashboard} aria-labelledby="overview">
      <header className={styles.header}>
        <div>
          <h1 id="overview">Tổng quan quản trị</h1>
          <p className={styles.subtitle}>
            Theo dõi hoạt động cổng thông tin, tương tác bài viết và tình trạng
            giải quyết phản ánh.
          </p>
        </div>
        <div className={styles.headerActions}>
          <span
            className={styles.livePill}
            title="Số người dùng đang mở trang công khai và quản trị"
          >
            <span className={styles.liveDot} aria-hidden="true" />
            <span>{activeUsers.total} đang hoạt động</span>
          </span>
          <button
            type="button"
            className={styles.refreshBtn}
            disabled={refreshing}
            onClick={handleManualRefresh}
          >
            <Icon name="refresh" />
            <span>{refreshing ? "Đang cập nhật…" : "Làm mới"}</span>
          </button>
          <span className={styles.updatedAt}>
            Cập nhật: {dateTimeFormat.format(new Date(data.generatedAt))}
          </span>
        </div>
      </header>

      {error && (
        <p className={forms.error} role="alert">
          {error}
        </p>
      )}

      {/* KPI Cards */}
      <div className={styles.kpiGrid}>
        <article className={styles.kpiCard}>
          <div className={styles.kpiTop}>
            <span className={styles.kpiLabel}>Người đang hoạt động</span>
            <span className={`${styles.kpiIcon} ${styles.toneGreen}`}>
              <Icon name="people" />
            </span>
          </div>
          <strong className={styles.kpiValue}>{activeUsers.total}</strong>
          <p className={styles.kpiMeta}>
            {activeUsers.publicVisitors} người dân đang xem ·{" "}
            {activeUsers.adminOnline} quản trị
          </p>
        </article>

        <Link
          href="/admin/posts"
          className={`${styles.kpiCard} ${styles.kpiCardLink}`}
        >
          <div className={styles.kpiTop}>
            <span className={styles.kpiLabel}>Tương tác bài viết</span>
            <span className={`${styles.kpiIcon} ${styles.toneRed}`}>
              <Icon name="like" />
            </span>
          </div>
          <strong className={styles.kpiValue}>{totalEngagement}</strong>
          <p className={styles.kpiMeta}>
            {summary.posts.totalLikes} lượt thích ·{" "}
            {summary.posts.totalComments} bình luận
          </p>
        </Link>

        <Link
          href="/admin/posts"
          className={`${styles.kpiCard} ${styles.kpiCardLink}`}
        >
          <div className={styles.kpiTop}>
            <span className={styles.kpiLabel}>Tin tức & Bài viết</span>
            <span className={`${styles.kpiIcon} ${styles.toneBlue}`}>
              <Icon name="file" />
            </span>
          </div>
          <strong className={styles.kpiValue}>{summary.posts.total}</strong>
          <p className={styles.kpiMeta}>
            +{summary.posts.publishedLast7Days} bài trong 7 ngày ·{" "}
            {summary.categories.total} chuyên mục
          </p>
        </Link>

        <Link
          href="/admin/feedbacks"
          className={`${styles.kpiCard} ${styles.kpiCardLink}`}
        >
          <div className={styles.kpiTop}>
            <span className={styles.kpiLabel}>Phản ánh chưa giải quyết</span>
            <span className={`${styles.kpiIcon} ${styles.toneGold}`}>
              <Icon name="alert" />
            </span>
          </div>
          <strong className={styles.kpiValue}>
            {summary.feedbacks.unresolved}
          </strong>
          <p className={styles.kpiMeta}>
            {summary.feedbacks.pending} chờ xử lý ·{" "}
            {summary.feedbacks.processing} đang xử lý
          </p>
        </Link>

        <Link
          href="/admin/feedbacks"
          className={`${styles.kpiCard} ${styles.kpiCardLink}`}
        >
          <div className={styles.kpiTop}>
            <span className={styles.kpiLabel}>Phản ánh đã giải quyết</span>
            <span className={`${styles.kpiIcon} ${styles.toneGreen}`}>
              <Icon name="check" />
            </span>
          </div>
          <strong className={styles.kpiValue}>
            {summary.feedbacks.resolved}
          </strong>
          <p className={styles.kpiMeta}>
            Tỷ lệ hoàn thành {resolvedRate}% ({summary.feedbacks.resolved}/
            {summary.feedbacks.total})
          </p>
        </Link>

        <Link
          href="/admin/resolutions"
          className={`${styles.kpiCard} ${styles.kpiCardLink}`}
        >
          <div className={styles.kpiTop}>
            <span className={styles.kpiLabel}>Nghị quyết & Hệ thống</span>
            <span className={`${styles.kpiIcon} ${styles.toneBlue}`}>
              <Icon name="barChart" />
            </span>
          </div>
          <strong className={styles.kpiValue}>
            {summary.resolutions.total}
          </strong>
          <p className={styles.kpiMeta}>
            {summary.resolutions.totalLikes} thích nghị quyết ·{" "}
            {summary.banners.active}/{summary.banners.total} banner bật
          </p>
        </Link>
      </div>

      {/* Charts Row */}
      <div className={styles.chartsGrid}>
        <section
          className={styles.panel}
          aria-labelledby="chart-activity-title"
        >
          <div className={styles.panelHeader}>
            <div>
              <h2 id="chart-activity-title">
                Biểu đồ hoạt động 7 ngày gần nhất
              </h2>
              <span className={styles.panelSub}>
                Số lượng bài viết, bình luận và phản ánh phát sinh
              </span>
            </div>
            <div className={styles.legend}>
              <span className={styles.legendItem}>
                <span
                  className={styles.swatch}
                  style={{ background: "#871f30" }}
                />
                Bài viết
              </span>
              <span className={styles.legendItem}>
                <span
                  className={styles.swatch}
                  style={{ background: "#d99b26" }}
                />
                Bình luận
              </span>
              <span className={styles.legendItem}>
                <span
                  className={styles.swatch}
                  style={{ background: "#2563eb" }}
                />
                Phản ánh
              </span>
            </div>
          </div>
          <ActivityBarChart days={dailyActivity} />
        </section>

        <section
          className={styles.panel}
          aria-labelledby="chart-feedback-title"
        >
          <div className={styles.panelHeader}>
            <div>
              <h2 id="chart-feedback-title">Tình trạng giải quyết phản ánh</h2>
              <span className={styles.panelSub}>
                Tổng cộng {summary.feedbacks.total} phản ánh đã tiếp nhận
              </span>
            </div>
          </div>
          <FeedbackDonutChart
            pending={summary.feedbacks.pending}
            processing={summary.feedbacks.processing}
            resolved={summary.feedbacks.resolved}
          />
        </section>
      </div>

      {/* Category Engagement + Top Engaged Posts */}
      <div className={styles.opsGrid}>
        <section
          className={styles.panel}
          aria-labelledby="category-engagement-title"
        >
          <div className={styles.panelHeader}>
            <div>
              <h2 id="category-engagement-title">Tương tác theo chuyên mục</h2>
              <span className={styles.panelSub}>
                Tổng lượt thích và bình luận theo từng chuyên mục
              </span>
            </div>
            <div className={styles.legend}>
              <span className={styles.legendItem}>
                <span
                  className={styles.swatch}
                  style={{ background: "#9f2238" }}
                />
                Lượt thích
              </span>
              <span className={styles.legendItem}>
                <span
                  className={styles.swatch}
                  style={{ background: "#d99b26" }}
                />
                Bình luận
              </span>
            </div>
          </div>
          {engagementByCategory.length > 0 ? (
            <ul className={styles.categoryBars}>
              {engagementByCategory.map((cat) => {
                const likesPct = (cat.likesCount / maxCategoryEngagement) * 100;
                const commentsPct =
                  (cat.commentsCount / maxCategoryEngagement) * 100;
                return (
                  <li key={cat.slug} className={styles.categoryBarRow}>
                    <div className={styles.categoryBarMeta}>
                      <strong>{cat.name}</strong>
                      <span>
                        {cat.postsCount} bài · {cat.likesCount} thích ·{" "}
                        {cat.commentsCount} bình luận
                      </span>
                    </div>
                    <div className={styles.trackBar} aria-hidden="true">
                      <div
                        className={styles.segmentLikes}
                        style={{ width: `${likesPct}%` }}
                      />
                      <div
                        className={styles.segmentComments}
                        style={{ width: `${commentsPct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className={styles.emptyText}>Chưa có chuyên mục nào.</p>
          )}
        </section>

        <section className={styles.panel} aria-labelledby="top-posts-title">
          <div className={styles.panelHeader}>
            <div>
              <h2 id="top-posts-title">Bài viết tương tác nổi bật</h2>
              <span className={styles.panelSub}>
                Xếp hạng theo tổng lượt thích và bình luận
              </span>
            </div>
          </div>
          {topPosts.length > 0 ? (
            <ul className={styles.itemList}>
              {topPosts.map((post) => (
                <li key={post.id}>
                  <Link
                    href={`/admin/posts/${post.id}/comments`}
                    className={styles.itemCard}
                  >
                    <div className={styles.itemBody}>
                      <strong>{post.title}</strong>
                      <small>{post.categoryName}</small>
                    </div>
                    <div className={styles.metricsChips}>
                      <span className={styles.metricsChip} title="Lượt thích">
                        <Icon name="like" /> {post.likesCount}
                      </span>
                      <span className={styles.metricsChip} title="Bình luận">
                        <Icon name="chat" /> {post.commentsCount}
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.emptyText}>Chưa có bài viết nào.</p>
          )}
          <Link href="/admin/posts" className={styles.panelFooterLink}>
            Quản lý tất cả bài viết →
          </Link>
        </section>
      </div>

      {/* Feedback Resolution Lists + Recent Activities */}
      <div className={styles.opsGrid}>
        <section className={styles.panel} aria-labelledby="feedback-ops-title">
          <div className={styles.panelHeader}>
            <div>
              <h2 id="feedback-ops-title">Theo dõi phản ánh</h2>
              <span className={styles.panelSub}>
                Phân loại phản ánh chưa giải quyết và đã giải quyết
              </span>
            </div>
            <div
              className={styles.tabs}
              role="tablist"
              aria-label="Lọc trạng thái phản ánh"
            >
              <button
                type="button"
                role="tab"
                aria-selected={feedbackTab === "unresolved"}
                data-active={feedbackTab === "unresolved"}
                className={styles.tabBtn}
                onClick={() => setFeedbackTab("unresolved")}
              >
                Chưa giải quyết ({summary.feedbacks.unresolved})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={feedbackTab === "resolved"}
                data-active={feedbackTab === "resolved"}
                className={styles.tabBtn}
                onClick={() => setFeedbackTab("resolved")}
              >
                Đã giải quyết ({summary.feedbacks.resolved})
              </button>
            </div>
          </div>

          {shownFeedbacks.length > 0 ? (
            <ul className={styles.itemList}>
              {shownFeedbacks.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/admin/feedbacks?feedback=${item.id}`}
                    className={styles.itemCard}
                  >
                    <div className={styles.itemBody}>
                      <strong>{item.title}</strong>
                      <small>
                        {item.senderName} · {item.location} ·{" "}
                        {dateTimeFormat.format(new Date(item.timestamp))}
                      </small>
                    </div>
                    <span
                      className={`${styles.statusBadge} ${styles["status" + item.status]}`}
                    >
                      {statusLabels[item.status]}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.emptyText}>
              {feedbackTab === "unresolved"
                ? "Tuyệt vời! Hiện không còn phản ánh nào tồn đọng."
                : "Chưa có phản ánh nào được đánh dấu đã giải quyết."}
            </p>
          )}
          <Link href="/admin/feedbacks" className={styles.panelFooterLink}>
            Mở trang xử lý phản ánh →
          </Link>
        </section>

        <section
          className={styles.panel}
          aria-labelledby="recent-activity-title"
        >
          <div className={styles.panelHeader}>
            <div>
              <h2 id="recent-activity-title">Hoạt động gần đây</h2>
              <span className={styles.panelSub}>
                Bài viết, bình luận, phản ánh và nghị quyết mới nhất
              </span>
            </div>
          </div>
          {recentActivities.length > 0 ? (
            <ul className={styles.itemList}>
              {recentActivities.map((activity) => (
                <li key={activity.id}>
                  <Link href={activity.href} className={styles.itemCard}>
                    <div className={styles.itemBody}>
                      <strong>{activity.title}</strong>
                      <small>
                        {activity.subtitle} ·{" "}
                        {dateTimeFormat.format(new Date(activity.timestamp))}
                      </small>
                    </div>
                    <span className={styles.activityType}>
                      {activityTypeLabels[activity.type]}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.emptyText}>
              Chưa có hoạt động nào được ghi nhận.
            </p>
          )}
        </section>
      </div>
    </section>
  );
}
