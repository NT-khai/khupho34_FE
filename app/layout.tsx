import type { Metadata } from "next";
import Footer from "./components/footer";
import Header from "./components/header";
import "./globals.css";

export const metadata: Metadata = {
  title: "Khu phố 34 | Phường Thủ Đức",
  description: "Thông tin khu phố, hướng dẫn thủ tục và kết nối cộng đồng tại Khu phố 34, phường Thủ Đức.",
  icons: { icon: "/logo.png", apple: "/logo.png" },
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
        <Header />
        <main id="noi-dung" tabIndex={-1}>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
