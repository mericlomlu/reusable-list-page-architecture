import type { ReactNode } from "react";

/**
 * Lets `not-found.tsx` handle addresses outside a locale. The document itself
 * comes from the locale layout or from StandaloneDocument.
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
