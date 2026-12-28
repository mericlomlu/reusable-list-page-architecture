import { notFound } from "next/navigation";

// Without this the browser restores the overview's title and robots tag.
export function generateMetadata(): never {
  notFound();
}

/** Sends unknown paths under a locale to that locale's not-found page. */
export default function UnknownPage() {
  notFound();
}
