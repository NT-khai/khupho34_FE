"use client";

import Icon from "./ui-icon";

export default function ThemeToggle({
  showLabel = false,
}: {
  showLabel?: boolean;
}) {
  function toggleTheme() {
    const root = document.documentElement;
    const isDark = root.dataset.theme
      ? root.dataset.theme === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
    const theme = isDark ? "light" : "dark";
    root.dataset.theme = theme;

    try {
      window.localStorage.setItem("khupho-theme", theme);
    } catch {
      // The current page can still change theme when storage is unavailable.
    }
  }

  return (
    <button
      className={
        showLabel ? "theme-toggle theme-toggle-labeled" : "theme-toggle"
      }
      type="button"
      aria-label="Đổi giao diện sáng hoặc tối"
      title="Đổi giao diện sáng hoặc tối"
      onClick={toggleTheme}
    >
      <span className="theme-moon">
        <Icon name="moon" />
        {showLabel && <span className="theme-label">Tối</span>}
      </span>
      <span className="theme-sun">
        <Icon name="sun" />
        {showLabel && <span className="theme-label">Sáng</span>}
      </span>
    </button>
  );
}
