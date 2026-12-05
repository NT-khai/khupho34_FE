import { Suspense } from "react";
import Header from "../components/header";
import Footer from "../components/footer";
import VisitorPresence from "../components/visitor-presence";
import SitePopupNotification from "../components/site-popup-notification";
import SeasonalEffects from "../components/seasonal-effects";
import { getSiteAppearance } from "../public-content-server";

async function PublicAppearance() {
  const appearance = await getSiteAppearance();
  if (!appearance) return null;
  if (appearance.mourning) return <span hidden data-site-mourning="" />;
  if (appearance.effect === "off") return null;
  return <SeasonalEffects season={appearance.effect} />;
}

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Suspense fallback={null}>
        <PublicAppearance />
      </Suspense>
      <VisitorPresence />
      <SitePopupNotification />
      <Header />
      <main id="noi-dung" tabIndex={-1}>{children}</main>
      <Footer />
    </>
  );
}
