import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Tatari ታታሪ — Your skill is your strength.",
    short_name: "Tatari",
    description: "Your skill is your strength · ችሎታዎ ጥንካሬዎ ነው። — the unified skilled-workforce and services marketplace of Ethiopia.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#0B0D0C",
    theme_color: "#0B0D0C",
    lang: "en",
    dir: "ltr",
    categories: ["business", "jobs", "shopping"],
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      {
        name: "Find work",
        short_name: "Find work",
        description: "Browse open jobs and daily-work gigs",
        url: "/browse/jobs",
      },
      {
        name: "Hire talent",
        short_name: "Hire",
        description: "Hire verified professionals for your business",
        url: "/business",
      },
      {
        name: "Book a pro",
        short_name: "Book",
        description: "Book a verified professional for a service",
        url: "/services",
      },
    ],
  };
}
