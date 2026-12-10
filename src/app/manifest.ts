import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Tatari (ታታሪ) — Your skill is your strength.",
    short_name: "Tatari",
    description: "The unified skilled-workforce and services marketplace of Ethiopia.",
    start_url: "/",
    display: "standalone",
    background_color: "#0B0D0C",
    theme_color: "#0B0D0C",
    lang: "en",
    dir: "ltr",
    categories: ["business", "jobs", "shopping"],
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
  };
}
