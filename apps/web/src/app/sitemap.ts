import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = [
    "",
    "/stage",
    "/jeweller",
    "/jeweller/issue",
    "/jeweller/returns",
    "/jeweller/reconcile",
    "/karigar",
    "/karigar/passport",
    "/ledger",
    "/transit/TP-SHETTY-ORD14-DEMO",
    "/privacy",
    "/terms",
  ];
  return routes.map((route) => ({
    url: `http://localhost:3000${route}`,
    changeFrequency: "weekly",
    priority: route === "" || route === "/stage" ? 1 : 0.7,
  }));
}
