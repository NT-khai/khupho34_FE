import Header from "../components/header";
import Footer from "../components/footer";
import VisitorPresence from "../components/visitor-presence";
import SitePopupNotification from "../components/site-popup-notification";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <VisitorPresence />
      <SitePopupNotification />
      <Header />
      <main id="noi-dung" tabIndex={-1}>{children}</main>
      <Footer />
    </>
  );
}
