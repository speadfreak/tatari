import { PrismaClient } from "@prisma/client";
const p = new PrismaClient();
async function main() {
  const users = await p.user.findMany({ select: { username: true, role: true, isActive: true, name: true } });
  console.log("USERS:", JSON.stringify(users));
  console.log("CATEGORIES:", await p.category.count());
  console.log("SETTINGS:", (await p.platformSetting.findMany({ select: { key: true } })).map(s => s.key).join(", "));
  console.log("FLAGS:", (await p.featureFlag.findMany({ select: { key: true, enabled: true } })).map(f => `${f.key}=${f.enabled}`).join(", "));
}
main().finally(() => p.$disconnect());
