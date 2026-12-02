import type { Metadata } from "next";
import Link from "next/link";
import Icon from "@/app/components/ui-icon";
import FeedbackForm from "./feedback-form";

export const metadata: Metadata = {
  title: "Phản ánh và góp ý | Khu phố 34",
  description: "Gửi phản ánh hoặc góp ý cho Khu phố 34, phường Thủ Đức.",
};

export default function FeedbackPage() {
  return (
    <div className="container news-page">
      <nav aria-label="Đường dẫn" className="news-breadcrumb">
        <Link href="/">Trang chủ</Link>
        <span aria-hidden="true">/</span>
        <span aria-current="page">Phản ánh</span>
      </nav>
      <header className="panel news-heading">
        <span className="icon-tile blue"><Icon name="chat" /></span>
        <h1>Phản ánh và góp ý</h1>
      </header>
      <FeedbackForm />
      <section className="contact-panel" aria-labelledby="contact-title">
        <span className="icon-tile gold"><Icon name="pin" /></span>
        <div>
          <h2 id="contact-title">Liên hệ với địa phương</h2>
          <p>Để phản ánh vấn đề hoặc góp ý về hoạt động của khu phố, bạn có thể liên hệ Ban điều hành Khu phố 34 hoặc UBND phường Thủ Đức.</p>
        </div>
      </section>
    </div>
  );
}
