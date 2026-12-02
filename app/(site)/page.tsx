import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import NewsList, { NewsMessage } from "@/app/components/news-list";
import OrganizationLinks from "@/app/components/organization-links";
import Icon from "@/app/components/ui-icon";
import { getLatestNews } from "@/app/news-api";

const sections = [
  { href: "#thong-bao", icon: "bell", tone: "red", title: "Thông báo", text: "Cập nhật tin tức và lịch hoạt động của khu phố." },
  { href: "#thu-tuc", icon: "file", tone: "gold", title: "Hướng dẫn thủ tục", text: "Tìm hiểu cách chuẩn bị và nộp hồ sơ hành chính." },
  { href: "#doan-the", icon: "people", tone: "green", title: "Đoàn thể", text: "Tìm hiểu các tổ chức và hoạt động cộng đồng." },
  { href: "/phan-anh", icon: "chat", tone: "blue", title: "Phản ánh", text: "Xem cách liên hệ để phản ánh hoặc góp ý." },
] as const;

const procedures = [
  { title: "Cư trú và tạm trú", text: "Kiểm tra thành phần hồ sơ và hình thức nộp tại cơ quan công an có thẩm quyền hoặc trên cổng dịch vụ công." },
  { title: "Hộ tịch và chứng thực", text: "Tra cứu thủ tục tương ứng theo địa bàn để biết giấy tờ cần chuẩn bị, cơ quan tiếp nhận và thời hạn giải quyết." },
  { title: "Theo dõi hồ sơ", text: "Giữ mã hồ sơ trên giấy tiếp nhận hoặc thông báo điện tử. Dùng mã này để tra cứu tại nơi đã nộp hồ sơ." },
];

async function LatestNews() {
  const posts = await getLatestNews();
  if (!posts) return <NewsMessage>Chưa tải được thông báo khu phố.</NewsMessage>;
  return <NewsList posts={posts.map((post) => ({
    ...post,
    categorySlug: post.category.slug,
    categoryName: post.category.name,
  }))} />;
}

export default function Home() {
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="container hero-inner">
          <div className="hero-copy">
            <p className="hero-kicker">Cổng thông tin khu phố</p>
            <h1 id="hero-title">Khu phố 34</h1>
            <p className="hero-location">Phường Thủ Đức</p>
            <p className="hero-description">Theo dõi thông báo, tìm hiểu thủ tục hành chính và kết nối với cộng đồng khu phố.</p>
            <div className="hero-actions">
              <a className="button button-primary" href="#thong-bao"><Icon name="bell" /> Xem thông báo</a>
              <a className="button button-secondary" href="#thu-tuc">Hướng dẫn thủ tục</a>
            </div>
          </div>
          <div className="hero-emblem" aria-hidden="true">
            <div className="emblem-ring">
              <Image src="/logo.webp" width={250} height={250} alt="" sizes="(max-width: 42rem) 130px, (max-width: 64rem) 200px, 250px" />
            </div>
          </div>
        </div>
      </section>

      <div className="container content">
        <section aria-labelledby="quick-title">
          <h2 className="section-title" id="quick-title">Truy cập nhanh</h2>
          <div className="quick-grid">
            {sections.map(({ href, icon, tone, title, text }) => (
              <Link className="quick-card" href={href} key={href}>
                <span className={`icon-tile ${tone}`}><Icon name={icon} /></span>
                <h3>{title}</h3>
                <p>{text}</p>
              </Link>
            ))}
          </div>
        </section>

        <div className="information-grid">
          <section id="thong-bao" aria-labelledby="notice-title">
            <h2 className="section-title" id="notice-title">Thông báo khu phố</h2>
            <Suspense fallback={<NewsMessage>Đang tải thông báo…</NewsMessage>}>
              <LatestNews />
            </Suspense>
          </section>
          <section id="thu-tuc" aria-labelledby="procedure-title">
            <h2 className="section-title" id="procedure-title">Hướng dẫn thủ tục</h2>
            <div className="panel procedure-panel">
              {procedures.map(({ title, text }) => (
                <details key={title}>
                  <summary>{title}<Icon name="plus" /></summary>
                  <p>{text}</p>
                </details>
              ))}
            </div>
          </section>
        </div>

        <section id="doan-the" aria-labelledby="organization-title">
          <h2 className="section-title" id="organization-title">Đoàn thể khu phố</h2>
          <Suspense fallback={<NewsMessage>Đang tải danh mục…</NewsMessage>}>
            <OrganizationLinks />
          </Suspense>
        </section>
      </div>
    </>
  );
}
