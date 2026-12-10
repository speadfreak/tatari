import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { toggleUserActiveAction, changeRoleAction } from "@/actions/admin";
import { Avatar, Badge, Card, EmptyState } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";
import type { Role } from "@prisma/client";

export const dynamic = "force-dynamic";

const ALL_ROLES: Role[] = [
  "SUPER_ADMIN",
  "ADMIN",
  "MODERATOR",
  "VERIFIER",
  "SUPPORT",
  "FINANCE",
  "CONTENT_EDITOR",
  "SEO_MANAGER",
  "AGENT",
  "WORKER",
  "EMPLOYER_OWNER",
  "CUSTOMER",
];

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const me = await getSessionUser();
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const roleFilter = sp.role ?? "";
  const page = Math.max(1, Number(sp.page) || 1);
  const PER = 20;

  const where = {
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" as const } },
            { username: { contains: q, mode: "insensitive" as const } },
            { email: { contains: q, mode: "insensitive" as const } },
            { phone: { contains: q } },
          ],
        }
      : {}),
    ...(roleFilter ? { role: roleFilter as Role } : {}),
  };

  const result = await safeDb(async () => {
    const [total, users, counts] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * PER,
        take: PER,
      }),
      prisma.user.groupBy({ by: ["role"], _count: { role: true } }),
    ]);
    return { total, users, counts };
  });

  const total = result?.total ?? 0;
  const users = result?.users ?? [];
  const counts = result?.counts ?? [];
  const pages = Math.max(1, Math.ceil(total / PER));
  const isSuper = me?.role === "SUPER_ADMIN";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-2xl font-bold">Users</h1>
        <Badge tone="gold">{total.toLocaleString()} total</Badge>
        <span className="text-xs text-muted">
          Suspend/restore and role changes are audit-logged. Super Admins cannot be suspended or re-roled here.
        </span>
      </div>

      {/* role chips */}
      <div className="flex flex-wrap gap-2">
        <a
          href="/admin/users"
          className={`rounded-full border px-3 py-1.5 text-xs ${!roleFilter ? "border-gold bg-gold-soft text-gold" : "border-line text-muted"}`}
        >
          All
        </a>
        {counts
          .sort((a, b) => b._count.role - a._count.role)
          .map((c) => (
            <a
              key={c.role}
              href={`/admin/users?role=${c.role}`}
              className={`rounded-full border px-3 py-1.5 text-xs ${roleFilter === c.role ? "border-gold bg-gold-soft text-gold" : "border-line text-muted"}`}
            >
              {c.role.replace("_", " ")} · {c._count.role}
            </a>
          ))}
      </div>

      {/* search */}
      <Card>
        <form action="/admin/users" method="get" className="flex gap-2">
          <input
            name="q"
            defaultValue={q}
            placeholder="Search name, username, email or phone…"
            className="h-10 min-w-0 flex-1 rounded-full border border-line bg-bg px-4 text-sm focus:border-gold focus:outline-none"
            aria-label="Search users"
          />
          {roleFilter && <input type="hidden" name="role" value={roleFilter} />}
          <button className="rounded-full bg-gold px-5 text-sm font-semibold text-[#171105]">Search</button>
        </form>
      </Card>

      {!isDbConfigured() ? (
        <EmptyState title="Database not connected" body="Connect DATABASE_URL to manage users." />
      ) : users.length === 0 ? (
        <EmptyState title="No users match." body="Try a different search, role filter or page." />
      ) : (
        <ul className="space-y-3">
          {users.map((u) => {
            const self = u.id === me?.id;
            return (
              <li key={u.id} className="lattice-corner rounded-2xl border border-line bg-surface/70 p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-3">
                  <Avatar name={u.name} />
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                      {u.name}
                      {u.isSample && <Badge tone="muted">sample</Badge>}
                      {!u.isActive && <Badge tone="red">suspended</Badge>}
                      {self && <Badge tone="gold">you</Badge>}
                    </p>
                    <p className="truncate text-xs text-muted">
                      {u.username ?? u.email ?? u.phone ?? "—"} · joined {formatDate(u.createdAt)} · badge level {u.verificationLevel}
                    </p>
                  </div>
                  <form action={changeRoleAction} className="flex items-center gap-2">
                    <input type="hidden" name="userId" value={u.id} />
                    <select
                      name="role"
                      defaultValue={u.role}
                      disabled={!isSuper || self || u.role === "SUPER_ADMIN"}
                      aria-label={`Role for ${u.name}`}
                      className="h-9 rounded-lg border border-line bg-surface-2 px-2 text-xs"
                    >
                      {ALL_ROLES.map((r) => (
                        <option key={r} value={r}>{r.replace("_", " ")}</option>
                      ))}
                    </select>
                    <button
                      disabled={!isSuper || self || u.role === "SUPER_ADMIN"}
                      className="rounded-full border border-line px-3 py-1.5 text-xs text-muted transition-colors hover:border-gold hover:text-gold disabled:opacity-40"
                    >
                      Set role
                    </button>
                  </form>
                  {!self && (
                    <form action={toggleUserActiveAction}>
                      <input type="hidden" name="userId" value={u.id} />
                      <input type="hidden" name="suspend" value={u.isActive ? "true" : "false"} />
                      <button
                        disabled={u.role === "SUPER_ADMIN" && !isSuper}
                        className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors disabled:opacity-40 ${
                          u.isActive
                            ? "border border-red/40 text-red hover:bg-red-soft"
                            : "bg-green text-white hover:opacity-90"
                        }`}
                      >
                        {u.isActive ? "Suspend" : "Restore"}
                      </button>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {pages > 1 && (
        <nav className="flex flex-wrap items-center justify-center gap-2" aria-label="Pagination">
          {Array.from({ length: Math.min(pages, 10) }, (_, i) => i + 1).map((p) => (
            <a
              key={p}
              href={`/admin/users?page=${p}${q ? `&q=${encodeURIComponent(q)}` : ""}${roleFilter ? `&role=${roleFilter}` : ""}`}
              className={`grid size-10 place-items-center rounded-full border text-sm ${
                p === page ? "border-gold bg-gold text-[#171105]" : "border-line text-muted hover:border-gold"
              }`}
            >
              {p}
            </a>
          ))}
        </nav>
      )}
    </div>
  );
}
