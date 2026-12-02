export type Field = {
  name: string;
  label: string;
  type?: "text" | "email" | "password" | "tel" | "number" | "textarea" | "lines";
  required?: boolean;
  nullable?: boolean;
  max?: number;
  min?: number;
  options?: readonly (readonly [string, string])[];
  lookup?: "categories" | "users";
  initial?: string;
};

export type Resource = {
  title: string;
  fields: readonly Field[];
  columns: readonly (readonly [string, string])[];
  upload?: boolean;
};

const feedbackStatus = [["PENDING", "Chờ xử lý"], ["PROCESSING", "Đang xử lý"], ["RESOLVED", "Đã xử lý"]] as const;
const bannerStatus = [["active", "Đang hiển thị"], ["off", "Đã tắt"]] as const;
const roleOptions = [["USER", "Người dùng"], ["SUPER_ADMIN", "Quản trị viên"]] as const;

export const resources = {
  posts: {
    title: "Bài viết",
    columns: [["title", "Tiêu đề"], ["categoryId", "Danh mục"], ["publishedAt", "Ngày đăng"]],
    fields: [
      { name: "title", label: "Tiêu đề", required: true, max: 255 },
      { name: "categoryId", label: "Danh mục", required: true, lookup: "categories" },
      { name: "authorId", label: "Tác giả", lookup: "users", nullable: true },
      { name: "thumbnailUrl", label: "Đường dẫn ảnh bìa", nullable: true, max: 500 },
      { name: "content", label: "Nội dung", type: "textarea", required: true },
      { name: "imageUrls", label: "Album ảnh, mỗi URL một dòng", type: "lines" },
    ],
  },
  categories: {
    title: "Danh mục",
    columns: [["name", "Tên"], ["slug", "Slug"], ["logoUrl", "Logo"]],
    fields: [
      { name: "name", label: "Tên danh mục", required: true, max: 150 },
      { name: "slug", label: "Slug (tự tạo khi để trống)", max: 150 },
      { name: "logoUrl", label: "Đường dẫn logo", nullable: true, max: 500 },
    ],
  },
  feedbacks: {
    title: "Phản ánh",
    columns: [["title", "Tiêu đề"], ["senderName", "Người gửi"], ["location", "Vị trí"], ["status", "Trạng thái"]],
    fields: [
      { name: "title", label: "Tiêu đề", required: true, max: 255 },
      { name: "senderName", label: "Họ và tên", required: true, max: 150 },
      { name: "senderPhone", label: "Số điện thoại", required: true, type: "tel", max: 40 },
      { name: "location", label: "Vị trí", required: true, max: 255 },
      { name: "imageUrl", label: "Đường dẫn ảnh bổ sung", nullable: true, max: 500 },
      { name: "status", label: "Trạng thái", options: feedbackStatus, initial: "PENDING" },
      { name: "content", label: "Nội dung", type: "textarea", required: true, max: 16000 },
    ],
  },
  resolutions: {
    title: "Nghị quyết",
    columns: [["title", "Tiêu đề"], ["pdfUrl", "Đường dẫn PDF"], ["issuedAt", "Ngày ban hành"]],
    fields: [
      { name: "title", label: "Tiêu đề", required: true, max: 255 },
      { name: "pdfUrl", label: "Đường dẫn PDF", required: true, max: 500 },
      { name: "issuedAt", label: "Ngày ban hành (YYYY-MM-DD hoặc ISO 8601)" },
    ],
  },
  banners: {
    title: "Banner",
    columns: [["imageUrl", "Ảnh"], ["linkUrl", "Liên kết"], ["status", "Trạng thái"], ["sortOrder", "Thứ tự"]],
    fields: [
      { name: "imageUrl", label: "Đường dẫn ảnh", required: true, max: 500 },
      { name: "linkUrl", label: "Liên kết đích", nullable: true, max: 500 },
      { name: "status", label: "Trạng thái", options: bannerStatus, initial: "active" },
      { name: "sortOrder", label: "Thứ tự", type: "number", min: 0, max: 4294967295, initial: "0" },
    ],
  },
  users: {
    title: "Người dùng",
    columns: [["fullName", "Họ và tên"], ["email", "Email"], ["role", "Vai trò"]],
    fields: [
      { name: "fullName", label: "Họ và tên", required: true, max: 100 },
      { name: "email", label: "Email", required: true, type: "email", max: 191 },
      { name: "password", label: "Mật khẩu", required: true, type: "password", min: 12, max: 128 },
      { name: "role", label: "Vai trò", options: roleOptions, initial: "USER" },
    ],
  },
} satisfies Record<string, Resource>;

export const postResources = {
  images: {
    title: "Ảnh bài viết",
    columns: [["imageUrl", "Đường dẫn ảnh"], ["sortOrder", "Thứ tự"]],
    fields: [
      { name: "imageUrl", label: "Đường dẫn ảnh", required: true, max: 500 },
      { name: "sortOrder", label: "Thứ tự", type: "number", min: 0, max: 4294967295 },
    ],
    upload: true,
  },
  comments: {
    title: "Bình luận bài viết",
    columns: [["fullName", "Họ và tên"], ["phone", "Số điện thoại"], ["content", "Nội dung"]],
    fields: [
      { name: "fullName", label: "Họ và tên", required: true, max: 150 },
      { name: "phone", label: "Số điện thoại", required: true, type: "tel", max: 40 },
      { name: "content", label: "Nội dung", required: true, type: "textarea", max: 16000 },
    ],
  },
} satisfies Record<string, Resource>;
