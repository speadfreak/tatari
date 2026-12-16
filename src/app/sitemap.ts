import type { MetadataRoute } from "next";

const APP_URL = process.env.APP_URL ?? "http://localhost:3000";

const ROUTES = [
  "",
  "/workers",
  "/business",
  "/services",
  "/browse",
  "/browse/jobs",
  "/browse/professionals",
  "/about",
  "/work-manager",
  "/pricing",
  "/trust",
  "/partners",
  "/contact",
  "/help",
  "/stories",
  "/terms",
  "/privacy",
  "/cookies",
  "/login",
  "/register",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return ROUTES.map((r) => ({
    url: `${APP_URL}${r}`,
    lastModified: now,
    changeFrequency: r === "" ? "daily" : "weekly",
    priority: r === "" ? 1 : r.startsWith("/browse") ? 0.9 : 0.7,
  }));
}
