import { useEffect, useState } from "react";

interface ThemeToggleProps {
  theme: string;
  onToggle: (theme: string) => void;
}

export const ThemeToggle = ({ theme, onToggle }: ThemeToggleProps) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  if (!mounted) return null;

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={() => onToggle(theme === "dark" ? "light" : "dark")}
      title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
    >
      {theme === "dark" ? "☀️" : "🌙"}
    </button>
  );
};

