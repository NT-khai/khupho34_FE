import type { Metadata } from "next";
import Link from "next/link";
import PolicyPage from "@/app/components/policy-page";

const title = "Điều khoản người dùng";

export const metadata: Metadata = {
  title: `${title} | Khu Phố 34`,
  description: "Quy định sử dụng cổng thông tin, gửi bình luận và phản ánh tại Khu Phố 34.",
};

export default function TermsPage() {
  return (
    <PolicyPage title={title}>
      <section>
        <h2>Sử dụng cổng thông tin</h2>
        <p>Website Khu Phố 34, phường Thủ Đức cung cấp tin tức, thông báo, nghị quyết và kênh phản ánh của người dân. Khi thực hiện thủ tục hoặc cần xác nhận thông tin hành chính, hãy liên hệ cơ quan có thẩm quyền.</p>
      </section>
      <section>
        <h2>Gửi bình luận và phản ánh</h2>
        <p>Hãy cung cấp thông tin chính xác, trình bày đúng chủ đề và chỉ gửi nội dung, hình ảnh mà bạn có quyền chia sẻ. Không đăng nội dung mạo danh, xúc phạm, quảng cáo không liên quan hoặc tiết lộ thông tin cá nhân của người khác khi chưa có quyền.</p>
        <p>Người quản trị có thể xử lý bình luận và phản ánh vi phạm các quy định trên. Xem <Link href="/quyen-rieng-tu">Quyền riêng tư</Link> để biết thông tin nào xuất hiện công khai.</p>
      </section>
      <section>
        <h2>Liên hệ</h2>
        <p>Để góp ý về nội dung hoặc cách sử dụng website, hãy xem thông tin liên hệ tại <Link href="/phan-anh">trang Phản ánh</Link>.</p>
      </section>
    </PolicyPage>
  );
}
