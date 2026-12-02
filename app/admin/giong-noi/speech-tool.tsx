"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import styles from "./speech.module.css";

type Session = { role: string; full_name: string };
type Download = { url: string; filename: string };

const maxChars = 20_000;
const jsonHeaders = { "Content-Type": "application/json" };

async function withSession(url: string, options: RequestInit = {}) {
  const response = await fetch(url, { ...options, cache: "no-store" });
  if (response.status !== 401) return response;

  const refresh = await fetch("/auth/refresh", {
    method: "POST",
    cache: "no-store",
    signal: options.signal,
  });
  return refresh.ok ? fetch(url, { ...options, cache: "no-store" }) : response;
}

function downloadFile(download: Download) {
  const link = document.createElement("a");
  link.href = download.url;
  link.download = download.filename;
  document.body.append(link);
  link.click();
  link.remove();
}

export default function SpeechTool() {
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [text, setText] = useState("");
  const [voice, setVoice] = useState("vi-VN-HoaiMyNeural");
  const [rate, setRate] = useState(10);
  const [merge, setMerge] = useState(true);
  const [error, setError] = useState("");
  const [download, setDownload] = useState<Download | null>(null);
  const generation = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    withSession("/auth/me", { signal: controller.signal })
      .then(async (response) => {
        if (response.ok) setSession(await response.json() as Session);
        else if (response.status !== 401) setError("Không thể kiểm tra phiên đăng nhập.");
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("Không kết nối được với máy chủ.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setChecking(false);
      });
    return () => {
      controller.abort();
      generation.current?.abort();
    };
  }, []);

  useEffect(() => () => {
    if (download) URL.revokeObjectURL(download.url);
  }, [download]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError("");
    setSigningIn(true);
    try {
      const response = await fetch("/auth/login", {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      });
      if (response.ok) {
        setSession(await response.json() as Session);
      } else if (response.status === 400 || response.status === 401) {
        setError("Email hoặc mật khẩu không đúng.");
      } else if (response.status === 429) {
        setError("Bạn đã thử đăng nhập quá nhiều lần. Vui lòng thử lại sau.");
      } else {
        setError("Chưa thể đăng nhập. Vui lòng thử lại.");
      }
    } catch {
      setError("Không kết nối được với máy chủ.");
    } finally {
      setSigningIn(false);
    }
  }

  async function generate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!text.trim()) {
      setError("Hãy nhập văn bản cần đọc.");
      return;
    }
    setError("");
    setDownload(null);
    setGenerating(true);
    const controller = new AbortController();
    generation.current = controller;
    try {
      const response = await withSession("/api/speech", {
        method: "POST",
        headers: jsonHeaders,
        body: JSON.stringify({ text, voice, rate, merge }),
        signal: controller.signal,
      });
      if (response.status === 401 || response.status === 403) {
        setSession(null);
        setError("Phiên quản trị đã hết hạn. Vui lòng đăng nhập lại.");
        return;
      }
      const expectedType = merge ? "audio/mpeg" : "application/zip";
      if (!response.ok || !response.headers.get("content-type")?.startsWith(expectedType)) {
        const messages: Record<number, string> = {
          429: "Máy chủ đang tạo âm thanh cho yêu cầu khác. Vui lòng thử lại.",
          502: "Dịch vụ giọng nói chưa trả được âm thanh. Vui lòng thử lại.",
          503: "Công cụ tạo giọng nói hiện chưa sẵn sàng.",
          504: "Yêu cầu tạo giọng nói đã quá thời gian chờ.",
        };
        setError(messages[response.status] ?? "Chưa tạo được âm thanh. Vui lòng thử lại.");
        return;
      }
      const audio = await response.blob();
      if (controller.signal.aborted) return;
      const result = {
        url: URL.createObjectURL(audio),
        filename: merge ? "giong-noi.mp3" : "giong-noi.zip",
      };
      setDownload(result);
      downloadFile(result);
    } catch {
      if (!controller.signal.aborted) setError("Kết nối bị gián đoạn. Vui lòng thử lại.");
    } finally {
      generation.current = null;
      if (!controller.signal.aborted) setGenerating(false);
    }
  }

  if (checking) return <p role="status">Đang kiểm tra phiên đăng nhập…</p>;

  if (!session || session.role !== "SUPER_ADMIN") {
    return (
      <form className={styles.login} onSubmit={signIn}>
        <p>{session
          ? "Tài khoản này không có quyền sử dụng công cụ. Hãy đăng nhập bằng tài khoản quản trị."
          : "Đăng nhập bằng tài khoản quản trị để tạo giọng nói."}</p>
        <label className={styles.field}>
          Email
          <input name="email" type="email" autoComplete="username" required />
        </label>
        <label className={styles.field}>
          Mật khẩu
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <button className={styles.primary} disabled={signingIn}>
          {signingIn ? "Đang đăng nhập…" : "Đăng nhập"}
        </button>
      </form>
    );
  }

  return (
    <form className={styles.form} onSubmit={generate}>
      <label className={styles.field}>
        Văn bản
        <textarea
          rows={9}
          maxLength={maxChars}
          value={text}
          onChange={(event) => setText(event.target.value)}
          aria-describedby="speech-length"
          placeholder="Nhập hoặc dán văn bản tiếng Việt"
          required
          disabled={generating}
        />
      </label>
      <p id="speech-length" className={styles.counter}>
        {text.length.toLocaleString("vi-VN")} / {maxChars.toLocaleString("vi-VN")} ký tự
      </p>
      <div className={styles.options}>
        <label className={styles.field}>
          Giọng đọc
          <select value={voice} onChange={(event) => setVoice(event.target.value)} disabled={generating}>
            <option value="vi-VN-HoaiMyNeural">Hoài My · Giọng nữ</option>
            <option value="vi-VN-NamMinhNeural">Nam Minh · Giọng nam</option>
          </select>
        </label>
        <label className={styles.field}>
          Điều chỉnh tốc độ (%)
          <input
            type="number"
            min={-50}
            max={100}
            step={1}
            value={rate}
            onChange={(event) => setRate(Number(event.target.value))}
            disabled={generating}
          />
        </label>
      </div>
      <label className={styles.checkbox}>
        <input checked={merge} type="checkbox" onChange={(event) => setMerge(event.target.checked)} disabled={generating} />
        Gộp thành một tệp MP3
      </label>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <div className={styles.actions}>
        <button className={styles.primary} disabled={generating || !text.trim()}>Tạo giọng nói</button>
        {download && <a className={styles.download} href={download.url} download={download.filename}>
          Tải lại {download.filename}
        </a>}
      </div>
      <p className={styles.status} role="status">
        {generating
          ? "Đang tạo âm thanh…"
          : download
            ? "Đã tạo xong âm thanh. Trình duyệt đã nhận yêu cầu tải tệp."
            : ""}
      </p>
    </form>
  );
}
