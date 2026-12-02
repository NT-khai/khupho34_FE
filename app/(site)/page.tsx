import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import BannerCarousel from "@/app/components/banner-carousel";
import LatestNewsView from "@/app/components/latest-news-view";
import { NewsMessage } from "@/app/components/news-list";
import OrganizationLinks from "@/app/components/organization-links";
import Icon from "@/app/components/ui-icon";
import { getLatestNews, getPublicBanners } from "@/app/news-api";

const sections = [
  {
    href: "#thong-bao",
    icon: "bell",
    tone: "red",
    title: "Bài đăng mới nhất",
    text: "Cập nhật tin tức và lịch hoạt động của khu phố.",
  },
  {
    href: "/nghi-quyet",
    icon: "file",
    tone: "gold",
    title: "Nghị quyết",
    text: "Xem trực tiếp các nghị quyết và văn bản của khu phố.",
  },
  {
    href: "#thu-tuc",
    icon: "people",
    tone: "green",
    title: "Thủ tục & Đoàn thể",
    text: "Tìm hiểu thủ tục hành chính và hoạt động cộng đồng.",
  },
  {
    href: "/phan-anh",
    icon: "chat",
    tone: "blue",
    title: "Phản ánh",
    text: "Gửi phản ánh kèm vị trí và hình ảnh trực tiếp.",
  },
] as const;

const procedures = [
  {
    title: "Cư trú và tạm trú",
    text: "Kiểm tra thành phần hồ sơ và hình thức nộp tại cơ quan công an có thẩm quyền hoặc trên cổng dịch vụ công.",
  },
  {
    title: "Hộ tịch và chứng thực",
    text: "Tra cứu thủ tục tương ứng theo địa bàn để biết giấy tờ cần chuẩn bị, cơ quan tiếp nhận và thời hạn giải quyết.",
  },
  {
    title: "Theo dõi hồ sơ",
    text: "Giữ mã hồ sơ trên giấy tiếp nhận hoặc thông báo điện tử. Dùng mã này để tra cứu tại nơi đã nộp hồ sơ.",
  },
];

async function HomeBanners() {
  const banners = await getPublicBanners();
  if (!banners?.length) return null;
  return <BannerCarousel banners={banners} />;
}

async function LatestNews() {
  const pageData = await getLatestNews(1);
  if (!pageData)
    return <NewsMessage>Chưa tải được bài đăng mới nhất.</NewsMessage>;
  return <LatestNewsView initialData={pageData} />;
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
            <p className="hero-description">
              Theo dõi thông báo, tìm hiểu thủ tục hành chính và kết nối với
              cộng đồng khu phố.
            </p>
            <div className="hero-actions">
              <a className="button button-primary" href="#thong-bao">
                <Icon name="bell" /> Xem bài đăng mới
              </a>
              <Link className="button button-secondary" href="/nghi-quyet">
                Xem nghị quyết
              </Link>
            </div>
          </div>
          <div className="hero-emblem" aria-hidden="true">
            <div className="emblem-ring">
              <Image
                src="/logo.webp"
                width={250}
                height={250}
                alt=""
                sizes="(max-width: 42rem) 130px, (max-width: 64rem) 200px, 250px"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="container content">
        <Suspense fallback={null}>
          <HomeBanners />
        </Suspense>

        <div className="information-grid">
          <section id="thong-bao" aria-labelledby="notice-title">
            <h2 className="section-title" id="notice-title">
              Bài đăng mới nhất
            </h2>
            <Suspense
              fallback={<NewsMessage>Đang tải bài đăng mới nhất…</NewsMessage>}
            >
              <LatestNews />
            </Suspense>
          </section>
          <section id="thu-tuc" aria-labelledby="procedure-title">
            <h2 className="section-title" id="procedure-title">
              Hướng dẫn thủ tục
            </h2>
            <div className="panel procedure-panel">
              {procedures.map(({ title, text }) => (
                <details key={title}>
                  <summary>
                    {title}
                    <Icon name="plus" />
                  </summary>
                  <p>{text}</p>
                </details>
              ))}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
