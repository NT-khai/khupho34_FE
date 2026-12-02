import type { Metadata } from "next";
import Link from "next/link";
import PolicyPage from "@/app/components/policy-page";

const title = "Quyền riêng tư";

export const metadata: Metadata = {
  title: `${title} | Khu Phố 34`,
  description: "Thông tin website Khu Phố 34 sử dụng khi bạn bình luận, gửi phản ánh hoặc truy cập.",
};

export default function PrivacyPage() {
  return (
    <PolicyPage title={title}>
      <section>
        <h2>Khi bạn gửi phản ánh</h2>
        <p>Biểu mẫu tiếp nhận họ tên, số điện thoại, tiêu đề, nội dung, địa điểm và ảnh đính kèm nếu có. Người quản trị sử dụng thông tin này để tiếp nhận, xem xét, cập nhật tình trạng xử lý và liên hệ khi cần.</p>
        <p>Bạn có thể nhập địa điểm thủ công. Khi bạn chọn định vị và cấp quyền trên trình duyệt, website có thể gửi tọa độ đến dịch vụ Nominatim của OpenStreetMap để gợi ý địa chỉ.</p>
      </section>
      <section>
        <h2>Khi bạn bình luận</h2>
        <p>Biểu mẫu bình luận nhận họ tên, số điện thoại và nội dung. Họ tên, nội dung và thời điểm đăng có thể xuất hiện công khai bên dưới bài viết. Số điện thoại được dùng để kiểm tra bình luận trùng lặp hoặc gửi quá nhiều lần và được giữ trong khu vực quản trị.</p>
      </section>
      <section>
        <h2>Lưu trữ trên trình duyệt</h2>
        <p>Website lưu tùy chọn giao diện và ghi nhớ một số lượt tương tác trên thiết bị. Mã phiên truy cập được dùng để đếm số người đang trực tuyến. Khu vực quản trị dùng cookie để duy trì phiên đăng nhập.</p>
      </section>
      <section>
        <h2>Yêu cầu về dữ liệu cá nhân</h2>
        <p>Bạn có thể dùng thông tin liên hệ tại <Link href="/phan-anh">trang Phản ánh</Link> để đề nghị xem, chỉnh sửa hoặc xóa dữ liệu cá nhân của mình theo quy định áp dụng. Vui lòng mô tả dữ liệu cần xử lý và chỉ cung cấp thông tin cần thiết.</p>
        <p>Tham khảo <a href="https://vanban.chinhphu.vn/?docid=214590&pageid=27160">Luật Bảo vệ dữ liệu cá nhân</a>.</p>
      </section>
    </PolicyPage>
  );
}
