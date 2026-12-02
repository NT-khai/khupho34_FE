export type Field = {
  name: string;
  label: string;
  type?: "text" | "email" | "password" | "tel" | "number" | "date" | "datetime-local" | "textarea";
  required?: boolean;
  nullable?: boolean;
  max?: number;
  min?: number;
  options?: readonly (readonly [string, string])[];
  initial?: string;
};

export type Resource = {
  title: string;
  fields: readonly Field[];
  columns: readonly (readonly [string, string])[];
  upload?: boolean;
  allowCreate?: boolean;
  paginated?: boolean;
  asset?: Asset;
};

export type Asset = {
  field: string;
  title: string;
  kind: "image" | "pdf";
  required?: boolean;
  removable?: boolean;
};

const feedbackStatus = [
  ["PENDING", "Chờ xử lý"],
  ["PROCESSING", "Đang xử lý"],
  ["RESOLVED", "Đã xử lý"],
] as const;
export const bannerStatus = [
  ["active", "Đang hiển thị"],
  ["off", "Đã tắt"],
] as const;
const roleOptions = [
  ["USER", "Người dùng"],
  ["SUPER_ADMIN", "Quản trị viên"],
] as const;

export const resources = {
  categories: {
    title: "Danh mục",
    paginated: true,
    asset: {
      field: "logoUrl",
      title: "Logo danh mục",
      kind: "image",
      removable: true,
    },
    columns: [
      ["name", "Tên"],
      ["slug", "Slug"],
      ["logoUrl", "Logo"],
    ],
    fields: [{ name: "name", label: "Tên danh mục", required: true, max: 150 }],
  },
  feedbacks: {
    title: "Phản ánh",
    allowCreate: false,
    columns: [
      ["title", "Tiêu đề"],
      ["senderName", "Người gửi"],
      ["location", "Vị trí"],
      ["status", "Trạng thái"],
    ],
    fields: [
      { name: "title", label: "Tiêu đề", required: true, max: 255 },
      { name: "senderName", label: "Họ và tên", required: true, max: 150 },
      {
        name: "senderPhone",
        label: "Số điện thoại",
        required: true,
        type: "tel",
        max: 40,
      },
      { name: "location", label: "Vị trí", required: true, max: 255 },
      {
        name: "imageUrl",
        label: "Đường dẫn ảnh bổ sung",
        nullable: true,
        max: 500,
      },
      {
        name: "status",
        label: "Trạng thái",
        options: feedbackStatus,
        initial: "PENDING",
      },
      {
        name: "content",
        label: "Nội dung",
        type: "textarea",
        required: true,
        max: 16000,
      },
    ],
  },
  resolutions: {
    title: "Nghị quyết",
    paginated: true,
    asset: {
      field: "pdfUrl",
      title: "Tệp nghị quyết",
      kind: "pdf",
      required: true,
    },
    columns: [
      ["title", "Tiêu đề"],
      ["pdfUrl", "Tệp PDF"],
      ["issuedAt", "Ngày ban hành"],
    ],
    fields: [
      { name: "title", label: "Tiêu đề", required: true, max: 255 },
      { name: "issuedAt", label: "Ngày ban hành", type: "date" },
    ],
  },
  banners: {
    title: "Banner",
    paginated: true,
    asset: {
      field: "imageUrl",
      title: "Ảnh banner",
      kind: "image",
      required: true,
    },
    columns: [
      ["imageUrl", "Ảnh"],
      ["status", "Trạng thái"],
    ],
    fields: [
      {
        name: "status",
        label: "Trạng thái",
        options: bannerStatus,
        initial: "active",
      },
    ],
  },
  "popup-notifications": {
    title: "Thông báo popup",
    paginated: true,
    asset: { field: "imageUrl", title: "Ảnh popup", kind: "image", removable: true },
    columns: [
      ["title", "Tiêu đề"],
      ["imageUrl", "Ảnh"],
      ["status", "Trạng thái"],
      ["startAt", "Bắt đầu"],
      ["endAt", "Kết thúc"],
    ],
    fields: [
      { name: "title", label: "Tiêu đề", required: true, max: 255 },
      { name: "content", label: "Nội dung", type: "textarea", nullable: true, max: 2000 },
      { name: "status", label: "Trạng thái", options: [["active", "Đã bật"], ["off", "Đã tắt"]], initial: "active", required: true },
      { name: "startAt", label: "Bắt đầu (giờ Việt Nam)", type: "datetime-local", required: true },
      { name: "endAt", label: "Kết thúc (giờ Việt Nam, không bắt buộc)", type: "datetime-local", nullable: true },
    ],
  },
  users: {
    title: "Người dùng",
    paginated: true,
    columns: [
      ["fullName", "Họ và tên"],
      ["email", "Email"],
      ["role", "Vai trò"],
    ],
    fields: [
      { name: "fullName", label: "Họ và tên", required: true, max: 100 },
      {
        name: "email",
        label: "Email",
        required: true,
        type: "email",
        max: 191,
      },
      {
        name: "password",
        label: "Mật khẩu",
        required: true,
        type: "password",
        min: 12,
        max: 128,
      },
      { name: "role", label: "Vai trò", options: roleOptions, initial: "USER" },
    ],
  },
} satisfies Record<string, Resource>;

export const postResources = {
  images: {
    title: "Ảnh bài viết",
    columns: [
      ["imageUrl", "Đường dẫn ảnh"],
      ["sortOrder", "Thứ tự"],
    ],
    fields: [
      {
        name: "sortOrder",
        label: "Thứ tự",
        type: "number",
        min: 0,
        max: 4294967295,
      },
    ],
    upload: true,
  },
  comments: {
    title: "Bình luận bài viết",
    allowCreate: false,
    columns: [
      ["fullName", "Họ và tên"],
      ["phone", "Số điện thoại"],
      ["content", "Nội dung"],
    ],
    fields: [
      { name: "fullName", label: "Họ và tên", required: true, max: 150 },
      {
        name: "phone",
        label: "Số điện thoại",
        required: true,
        type: "tel",
        max: 40,
      },
      {
        name: "content",
        label: "Nội dung",
        required: true,
        type: "textarea",
        max: 16000,
      },
    ],
  },
} satisfies Record<string, Resource>;
