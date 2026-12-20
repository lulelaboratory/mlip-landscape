import type { MetadataRoute } from "next";
import { getModelNodes } from "@/data/landscape-fill-status";
import { SITE_URL } from "./discovery";

const STATIC_PATHS = [
  "/",
  "/models",
  "/compare",
  "/alternatives",
  "/stats",
  "/learn",
  "/cite",
  "/policy",
  "/contributors",
  "/contribute",
];

export default function sitemap(): MetadataRoute.Sitemap {
  // Neither the deployment time nor the last review reliably dates a content change.
  const profiles = getModelNodes().map(({ id }) => `/models/${encodeURIComponent(id)}`);
  return [...STATIC_PATHS, ...profiles].map((path) => ({ url: `${SITE_URL}${path}` }));
}
