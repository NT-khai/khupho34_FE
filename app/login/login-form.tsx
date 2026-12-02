"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import forms from "@/app/components/forms.module.css";
import Icon from "@/app/components/ui-icon";
import {
  jsonHeaders,
  logout,
  safeAdminPath,
  withSession,
  type Session,
} from "@/app/session-api";
import styles from "./login.module.css";

export default function LoginForm() {
  const router = useRouter();
  const search = useSearchParams();
  const denied = search.get("access") === "denied";
  const nextPath = safeAdminPath(search.get("next"));

  const [error, setError] = useState(
    denied ? "Tài khoản này không có quyền quản trị." : "",
  );
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (denied) return;
    const controller = new AbortController();
    withSession("/auth/me", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok || controller.signal.aborted) return;
        const account = (await response.json()) as Session;
        if (account.role === "SUPER_ADMIN") {
          router.replace(nextPath);
        }
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [denied, nextPath, router]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/auth/login", {
        method: "POST",
        headers: jsonHeaders,
        credentials: "same-origin",
        body: JSON.stringify({
          email: data.get("email"),
          password: data.get("password"),
        }),
      });
      if (!response.ok) {
        setError(
          response.status === 429
            ? "Bạn đã thử quá nhiều lần. Vui lòng thử lại sau."
            : response.status === 400 || response.status === 401
              ? "Email hoặc mật khẩu không đúng."
              : "Chưa đăng nhập được. Vui lòng thử lại.",
        );
        return;
      }
      const session = (await response.json()) as Session;
      if (session.role !== "SUPER_ADMIN") {
        await logout().catch(() => undefined);
        setError("Tài khoản này không có quyền quản trị.");
        return;
      }
      router.replace(nextPath);
    } catch {
      setError("Không kết nối được với máy chủ.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={styles.form} onSubmit={signIn}>
      <label className={forms.field}>
        Email
        <input
          type="email"
          name="email"
          autoComplete="username"
          placeholder="admin@khupho34.vn"
          required
          disabled={busy}
        />
      </label>

      <label className={forms.field}>
        Mật khẩu
        <span className={styles.passwordWrap}>
          <input
            type={showPassword ? "text" : "password"}
            name="password"
            autoComplete="current-password"
            placeholder="Nhập mật khẩu"
            required
            disabled={busy}
          />
          <button
            type="button"
            className={styles.passwordToggle}
            aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            aria-pressed={showPassword}
            onClick={() => setShowPassword((visible) => !visible)}
          >
            <Icon name={showPassword ? "eyeOff" : "eye"} />
          </button>
        </span>
      </label>

      {error && (
        <p className={forms.error} role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        className={`${forms.primary} ${styles.submitBtn}`}
        disabled={busy}
      >
        {busy ? "Đang đăng nhập…" : "Đăng nhập"}
      </button>
    </form>
  );
}
