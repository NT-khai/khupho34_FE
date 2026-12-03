"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { pageNavigationCommitted } from "./page-navigation-state";

export default function PageNavigationProgress() {
  const pathname = usePathname();
  const query = useSearchParams().toString();

  useEffect(() => {
    pageNavigationCommitted();
  }, [pathname, query]);

  return (
    <div className="page-navigation-progress" aria-hidden="true">
      <span />
    </div>
  );
}
