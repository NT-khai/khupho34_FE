import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import LoginForm from "./login-form";
import styles from "./login.module.css";

export const metadata: Metadata = {
  title: "Đăng nhập quản trị | Khu phố 34",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <main className={styles.page}>
      <div className={styles.inner}>
        <Link className={styles.back} href="/">← Về trang chủ</Link>
        <h1>Đăng nhập quản trị</h1>
        <Suspense fallback={<p role="status">Đang mở trang đăng nhập…</p>}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
