import type { Metadata } from "next";
import { Suspense } from "react";
import AdminShell from "./admin-shell";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense
      fallback={
        <main className="container loading">
          <p role="status">Đang mở trang quản trị…</p>
        </main>
      }
    >
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
