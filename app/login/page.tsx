import type { Metadata } from "next";
import Image from "next/image";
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
      <div className={styles.cardWrap}>
        <header className={styles.brandHeader}>
          <div className={styles.logoRing}>
            <Image
              src="/logo.webp"
              width={88}
              height={88}
              alt="Logo Khu phố 34"
              priority
            />
          </div>
          <p className={styles.kicker}>Phường Thủ Đức</p>
          <h1>Khu phố 34</h1>
          <p className={styles.subtitle}>
            Đăng nhập hệ thống quản trị cổng thông tin
          </p>
        </header>

        <Suspense fallback={<p role="status">Đang mở trang đăng nhập…</p>}>
          <LoginForm />
        </Suspense>

        <footer className={styles.footerLinks}>
          <Link className={styles.back} href="/">
            ← Quay lại trang chủ
          </Link>
        </footer>
      </div>
    </main>
  );
}
