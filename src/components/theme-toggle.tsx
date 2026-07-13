"use client";

/**
 * Light/dark toggle. The brand tokens in globals.css flip under a `dark` class
 * on the document root, so toggling that class (and persisting the choice) is
 * all it takes. The moon/sun icons swap via the CSS `dark:` variant, so this
 * needs no React state — and a pre-paint inline script in the root layout
 * applies the saved choice before hydration (no flash, no icon mismatch).
 */
export function ThemeToggle() {
  function toggle() {
    const isDark = document.documentElement.classList.toggle("dark");
    localStorage.setItem("theme", isDark ? "dark" : "light");
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle light/dark mode"
      className="flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
    >
      <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 dark:hidden" aria-hidden="true">
        <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
      </svg>
      <svg
        viewBox="0 0 20 20"
        fill="currentColor"
        className="hidden h-4 w-4 dark:block"
        aria-hidden="true"
      >
        <path d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm0 12a4 4 0 100-8 4 4 0 000 8zm7-4a1 1 0 01-1 1h-1a1 1 0 110-2h1a1 1 0 011 1zM5 10a1 1 0 01-1 1H3a1 1 0 110-2h1a1 1 0 011 1zm10.66 5.66a1 1 0 01-1.42 0l-.7-.7a1 1 0 011.42-1.42l.7.7a1 1 0 010 1.42zM6.46 6.46a1 1 0 01-1.42 0l-.7-.7A1 1 0 015.76 4.34l.7.7a1 1 0 010 1.42zm9.9-1.42a1 1 0 010 1.42l-.7.7a1 1 0 11-1.42-1.42l.7-.7a1 1 0 011.42 0zM6.46 13.54a1 1 0 010 1.42l-.7.7a1 1 0 01-1.42-1.42l.7-.7a1 1 0 011.42 0zM10 16a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1z" />
      </svg>
    </button>
  );
}
