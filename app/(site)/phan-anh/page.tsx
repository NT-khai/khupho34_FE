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
    </div>
  );
}
