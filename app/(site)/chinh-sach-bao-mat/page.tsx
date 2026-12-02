import type { Metadata } from "next";
import Link from "next/link";
import PolicyPage from "@/app/components/policy-page";

const title = "Chính sách bảo mật";

export const metadata: Metadata = {
  title: `${title} | Khu Phố 34`,
  description: "Cách website Khu Phố 34 bảo vệ phiên quản trị và dữ liệu phản ánh.",
};

export default function SecurityPolicyPage() {
  return (
    <PolicyPage title={title}>
      <p>Website Khu Phố 34, phường Thủ Đức áp dụng kiểm soát truy cập cho khu vực quản trị và hồ sơ phản ánh.</p>
      <section>
        <h2>Quyền truy cập quản trị</h2>
        <p>Để mở khu vực quản trị, người dùng cần đăng nhập bằng tài khoản được cấp quyền. Website dùng cookie phiên để xác thực các yêu cầu quản trị.</p>
      </section>
      <section>
        <h2>Bảo vệ hồ sơ phản ánh</h2>
        <p>Thông tin liên hệ, nội dung và ảnh gửi qua biểu mẫu phản ánh được cung cấp cho người quản trị có quyền để xem xét và xử lý. Ảnh đính kèm trong hồ sơ phản ánh được truy cập qua khu vực quản trị.</p>
      </section>
      <section>
        <h2>Báo sự cố bảo mật</h2>
        <p>Nếu phát hiện sự cố bảo mật hoặc nghi ngờ dữ liệu bị truy cập trái phép, hãy dùng thông tin liên hệ tại <Link href="/phan-anh">trang Phản ánh</Link>. Khi liên hệ, hãy mô tả sự cố và tránh gửi mật khẩu, mã xác thực hoặc dữ liệu riêng tư qua nội dung công khai.</p>
        <p>Xem thêm <Link href="/quyen-rieng-tu">Quyền riêng tư</Link> để biết website sử dụng thông tin như thế nào.</p>
      </section>
    </PolicyPage>
  );
}
