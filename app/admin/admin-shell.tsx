"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useEffect, useState, type ReactNode } from "react";
import Icon from "@/app/components/ui-icon";
import { showToast } from "@/app/components/toast";
import ThemeToggle from "@/app/components/theme-toggle";
import forms from "@/app/components/forms.module.css";
import adminLogo from "@/public/logo.webp";
import { PAGE_TIMEOUT_MS } from "../../request-policy.mjs";
import {
  adminLoginHref,
  logout,
  type Session,
  withSession,
} from "@/app/session-api";
import { adminNavigation } from "./admin-navigation";
import { clearAdminListCache } from "./admin-list-cache";
import AdminNotifications from "./admin-notifications";
import styles from "./admin.module.css";

export const AdminSessionContext = createContext<Session | null>(null);

export default function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = useState<Session>();
  const [sessionAttempt, setSessionAttempt] = useState(0);
  const [error, setError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = AbortSignal.timeout(PAGE_TIMEOUT_MS);
    withSession("/auth/me", { signal: AbortSignal.any([controller.signal, timeout]) })
      .then(async (response) => {
        if (controller.signal.aborted) return;
        if (response.status === 401)
          router.replace(adminLoginHref(window.location.pathname));
        else if (!response.ok) setError("Không thể kiểm tra phiên đăng nhập.");
        else {
          const account = (await response.json()) as Session;
          if (controller.signal.aborted) return;
          if (account.role !== "SUPER_ADMIN")
            router.replace(adminLoginHref(window.location.pathname, true));
          else setSession(account);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError(timeout.aborted
            ? "Kiểm tra phiên đăng nhập quá 5 giây. Vui lòng thử lại."
            : "Không kết nối được với máy chủ.");
      });
    return () => {
      controller.abort();
      clearAdminListCache();
    };
  }, [router, sessionAttempt]);

  async function signOut() {
    setSigningOut(true);
    setError("");
    try {
      if (!(await logout()).ok) throw new Error("Logout failed");
      clearAdminListCache();
      setSession(undefined);
      router.replace("/login");
    } catch {
      showToast("Chưa đăng xuất được. Vui lòng thử lại.", "error");
    } finally {
      setSigningOut(false);
    }
  }

  if (!session)
    return (
      <main className="container loading">
        {error ? (
          <div className={forms.stack}>
            <p role="alert">{error}</p>
            <div className={forms.actions}>
              <button
                type="button"
                className={forms.secondary}
                onClick={() => {
                  setError("");
                  setSessionAttempt((attempt) => attempt + 1);
                }}
              >
                Thử lại
              </button>
              <Link href="/login">Về trang đăng nhập</Link>
            </div>
          </div>
        ) : (
          <p role="status">Đang kiểm tra phiên đăng nhập…</p>
        )}
      </main>
    );

  return (
    <div className={styles.shell}>
      <div className={styles.sidebarRail}>
        <aside className={styles.sidebar}>
          <div className={styles.sidebarHeader}>
            <Link href="/admin" className={styles.brand} aria-label="Tổng quan quản trị Khu phố 34">
              <Image
                src={adminLogo}
                width={48}
                height={48}
                alt=""
                className={styles.brandLogo}
              />
              <span className={styles.navLabel}>Khu phố 34</span>
            </Link>
            <button
              className={styles.menuToggle}
              type="button"
              aria-controls="admin-nav"
              aria-expanded={menuOpen}
              aria-label={menuOpen ? "Đóng menu" : "Mở menu"}
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <Icon name={menuOpen ? "close" : "menu"} />
            </button>
          </div>
          <nav
            id="admin-nav"
            className={styles.navigation}
            data-open={menuOpen}
            aria-label="Điều hướng quản trị"
          >
            {adminNavigation.map(({ path, label, icon }) => (
              <Link
                key={path}
                href={path}
                onNavigate={() => setMenuOpen(false)}
                aria-current={
                  pathname === path ||
                  (path !== "/admin" && pathname.startsWith(path + "/"))
                    ? "page"
                    : undefined
                }
              >
                <Icon name={icon} />
                <span className={styles.navLabel}>{label}</span>
              </Link>
            ))}
          </nav>
          <Link className={styles.siteLink} href="/">
            <Icon name="arrowLeft" />
            <span className={styles.navLabel}>Xem website</span>
          </Link>
        </aside>
      </div>
      <div className={styles.workspace}>
        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <span className={styles.topbarBadge}>Quản trị Khu phố 34</span>
          </div>
          <div className={styles.topbarRight}>
            <ThemeToggle showLabel />
            <AdminNotifications accountId={session.id} />
            <span className={styles.topbarUser}>{session.full_name}</span>
            <button
              type="button"
              className={forms.secondary}
              disabled={signingOut}
              onClick={signOut}
            >
              Đăng xuất
            </button>
          </div>
        </header>
        <main className={styles.content}>
          {error && (
            <p className={forms.error} role="alert">
              {error}
            </p>
          )}
          <AdminSessionContext.Provider value={session}>
            {children}
          </AdminSessionContext.Provider>
        </main>
      </div>
    </div>
  );
}
