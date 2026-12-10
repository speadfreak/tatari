import { notFound } from "next/navigation";

/**
 * Rewrite target for unauthenticated /admin requests (see middleware.ts).
 * Renders the genuine 404 page — the admin panel leaves no trace.
 */
export default function Gate404Page() {
  notFound();
}
