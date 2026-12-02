import Header from "../components/header";
import Footer from "../components/footer";
import VisitorPresence from "../components/visitor-presence";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <VisitorPresence />
      <Header />
      <main id="noi-dung" tabIndex={-1}>{children}</main>
      <Footer />
    </>
  );
}
