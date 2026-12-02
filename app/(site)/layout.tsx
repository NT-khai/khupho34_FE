import Header from "../components/header";
import Footer from "../components/footer";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Header />
      <main id="noi-dung" tabIndex={-1}>{children}</main>
      <Footer />
    </>
  );
}
