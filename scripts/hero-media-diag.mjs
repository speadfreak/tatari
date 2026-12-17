// Diagnostic: inspect hero_media state — never prints secrets.
import { PrismaClient } from "@prisma/client";
const p = new PrismaClient();
const settings = await p.platformSetting.findMany({ where: { key: { in: ["hero_mode", "hero_media"] } } });
for (const s of settings) {
  if (s.key === "hero_media") {
    let v = null;
    try { v = JSON.parse(s.value); } catch { v = { parse: "FAILED" }; }
    console.log("hero_media updatedAt:", s.updatedAt.toISOString());
    console.log("  packId from url:", (v?.url ?? "").match(/api\/media\/([^/]+)\//)?.[1] ?? "(not a pack url)");
    console.log("  url:", v?.url);
    console.log("  credit:", v?.credit, "| license:", v?.license);
    console.log("  sourceName:", v?.sourceName);
    console.log("  blur present:", Boolean(v?.blur), "| blur len:", (v?.blur ?? "").length);
  } else {
    console.log(s.key, "=", s.value, "| updatedAt:", s.updatedAt.toISOString());
  }
}
const packs = await p.mediaVariant.groupBy({ by: ["packId"], _count: true, _max: { createdAt: true } });
console.log("\nMedia packs:");
for (const g of packs) console.log(" ", g.packId, "| variants:", g._count, "| uploaded:", g._max.createdAt.toISOString());
await p.$disconnect();
