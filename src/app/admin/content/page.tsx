import { prisma, safeDb, isDbConfigured } from "@/lib/db";
import { updateContentAction } from "@/actions/admin";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminContentPage() {
  const articles = (await safeDb(() => prisma.helpArticle.findMany({ orderBy: { order: "asc" } }))) ?? [];

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold">Content</h1>
      <p className="text-sm text-muted">
        Help articles and FAQ are bilingual-ready and feed the AI assistant's grounded answers. Rich-text editing ships with the CMS milestone; publish toggles are live below.
      </p>

      {!isDbConfigured() ? (
        <EmptyState title="Database not connected" body="Connect DATABASE_URL to manage content." />
      ) : articles.length === 0 ? (
        <EmptyState title="No articles yet" body="Run the seed to create the starter help articles." />
      ) : (
        <ul className="space-y-2">
          {articles.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface/70 p-4">
              <div className="min-w-0">
                <p className="text-sm font-medium">{a.titleEn}</p>
                <p className="text-xs text-muted">
                  {a.slug} • {a.category} • updated {formatDate(a.updatedAt)}
                </p>
              </div>
              <Badge tone={a.published ? "green" : "muted"} className="ms-auto">
                {a.published ? "published" : "draft"}
              </Badge>
              <form action={updateContentAction}>
                <input type="hidden" name="articleId" value={a.id} />
                <input type="hidden" name="published" value={a.published ? "false" : "true"} />
                <button className="rounded-full border border-line px-3 py-1.5 text-xs text-muted hover:border-gold hover:text-gold">
                  {a.published ? "Unpublish" : "Publish"}
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}

      <Card>
        <p className="text-sm font-semibold">Planned in this section</p>
        <ul className="mt-2 space-y-1 text-xs leading-relaxed text-muted">
          <li>• Stories manager (consent flag required per person)</li>
          <li>• FAQ editor (bilingual EN/AM fields)</li>
          <li>• Banners and announcement composer</li>
          <li>• Rich-text editor with HTML sanitization</li>
        </ul>
      </Card>
    </div>
  );
}
