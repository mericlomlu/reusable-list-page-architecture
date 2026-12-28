"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ReactNode } from "react";

/**
 * next-themes sets the theme with an inline script in the server HTML. Next.js
 * renders 404 and error pages again in the browser, where React never runs
 * scripts and warns about them. There the script is marked as data, and
 * next-themes applies the theme from its effect.
 */
const SCRIPT_PROPS = {
  type: typeof window === "undefined" ? "text/javascript" : "application/json",
};

export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      scriptProps={SCRIPT_PROPS}
    >
      {children}
    </NextThemesProvider>
  );
}
