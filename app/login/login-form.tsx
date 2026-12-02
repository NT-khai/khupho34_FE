"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import forms from "@/app/components/forms.module.css";
import { jsonHeaders, safeAdminPath, type Session } from "@/app/session-api";

export default function LoginForm() {
  const router = useRouter();
  const search = useSearchParams();
  const [error, setError] = useState(search.get("access") === "denied"
    ? "Tài khoản này không có quyền quản trị." : "");
  const [busy, setBusy] = useState(false);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/auth/login", {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({ email: data.get("email"), password: data.get("password") }),
      });
      if (!response.ok) {
        setError(response.status === 429
          ? "Bạn đã thử quá nhiều lần. Vui lòng thử lại sau."
          : response.status === 400 || response.status === 401
            ? "Email hoặc mật khẩu không đúng."
            : "Chưa đăng nhập được. Vui lòng thử lại.");
        return;
      }
      const session = await response.json() as Session;
      if (session.role !== "SUPER_ADMIN") {
        setError("Tài khoản này không có quyền quản trị.");
        return;
      }
      router.replace(safeAdminPath(search.get("next")));
    } catch {
      setError("Không kết nối được với máy chủ.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={forms.card} onSubmit={signIn}>
      <label className={forms.field}>Email<input type="email" name="email" autoComplete="username" required /></label>
      <label className={forms.field}>Mật khẩu<input type="password" name="password" autoComplete="current-password" required /></label>
      {error && <p className={forms.error} role="alert">{error}</p>}
      <button type="submit" className={forms.primary} disabled={busy}>{busy ? "Đang đăng nhập…" : "Đăng nhập"}</button>
    </form>
  );
}
