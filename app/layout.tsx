import type { Metadata } from "next";
import { Suspense } from "react";
import PageNavigationProgress from "./components/page-navigation-progress";
import ToastViewport from "./components/toast";
import "./globals.css";

export const metadata: Metadata = {
  title: "Khu phố 34 | Phường Thủ Đức",
  description:
    "Thông tin khu phố, hướng dẫn thủ tục và kết nối cộng đồng tại Khu phố 34, phường Thủ Đức.",
  icons: { icon: { url: "/logo.webp", type: "image/webp" } },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try {
              const theme = localStorage.getItem("khupho-theme");
              if (theme === "light" || theme === "dark") document.documentElement.dataset.theme = theme;
            } catch {}`,
          }}
        />
      </head>
      <body>
        <Suspense fallback={null}>
          <PageNavigationProgress />
        </Suspense>
        {children}
        <ToastViewport />
      </body>
    </html>
  );
}
