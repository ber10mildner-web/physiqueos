import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Clock, Sparkles } from "lucide-react";
import { getI18n } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n";
import { ARTICLES, getArticle } from "@/lib/learn/articles";
import { ideaIngredients, listRecipeIdeas } from "@/lib/recipes/catalog";
import { matchesFilters, recipeInsights } from "@/lib/recipes/insights";
import { recipeNutrition } from "@/lib/nutrition/recipe";
import { fitsGoal } from "@/lib/recipes/goal-fit";
import { getGoalOn } from "@/lib/data";
import { getToday } from "@/lib/auth";
import { formatNumber } from "@/lib/format";
import { claudeLink } from "@/lib/claude-link";
import { Card, Page, PageHeader, SectionTitle, buttonClass, cx } from "@/components/ui";

const SHOWN_RECIPES = 3;

export default async function ArticlePage({ params }: PageProps<"/nutrition/recipes/wissen/[slug]">) {
  const { slug } = await params;
  const { t, locale } = await getI18n();
  const article = getArticle(slug);
  if (!article) notFound();
  const text = article[locale];
  const filter = article.recipeFilter;
  const idx = ARTICLES.findIndex((a) => a.slug === article.slug);

  // A few recipe ideas that fit the article (same filter as on the Entdecken tab).
  let recipes: { slug: string; name: string; kcal: number | null; protein: number | null }[] = [];
  if (filter) {
    const goal = filter === "goal" ? await getToday().then((d) => getGoalOn(d)) : null;
    recipes = listRecipeIdeas(locale)
      .map((idea) => {
        const ings = ideaIngredients(idea);
        const n = recipeNutrition(ings, idea.cookedWeightG);
        const kcal = n.total.energy_kcal !== undefined ? n.total.energy_kcal / idea.servings : null;
        const protein = n.total.protein_g !== undefined ? n.total.protein_g / idea.servings : null;
        const ok = filter === "goal" ? fitsGoal({ energy_kcal: kcal ?? undefined, protein_g: protein ?? undefined }, goal) : matchesFilters(recipeInsights(ings, idea.cookedWeightG, idea.servings), [filter]);
        return ok ? { slug: idea.slug, name: idea.name, kcal, protein } : null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
    // articles with the same filter start at different recipes
    const start = recipes.length ? (idx * SHOWN_RECIPES) % recipes.length : 0;
    recipes = [...recipes.slice(start), ...recipes.slice(0, start)].slice(0, SHOWN_RECIPES);
  }
  const others = ARTICLES.filter((a) => a.slug !== article.slug);
  const next = [...others.slice(idx), ...others.slice(0, idx)].slice(0, 3);

  return (
    <Page>
      <PageHeader title={text.title} back={{ href: "/nutrition/recipes?tab=ideas", label: t.articles.back }} wrapTitle />
      <div className="-mt-3 mb-4 flex items-center gap-3 text-sm text-muted">
        <span>{t.learn.topics[article.topic]}</span>
        <span className="inline-flex items-center gap-1">
          <Clock className="size-3.5" /> {fmt(t.articles.readTime, { n: article.minutes })}
        </span>
      </div>

      <article className="space-y-5">
        <p className="text-[17px] leading-snug text-text">{text.teaser}</p>
        {text.sections.map((s, i) => (
          <section key={i} className="space-y-2">
            {s.h && <h2 className="text-lg font-semibold tracking-tight">{s.h}</h2>}
            {s.p.map((p, j) => (
              <p key={j} className="text-[15px] leading-relaxed text-muted">
                {p}
              </p>
            ))}
          </section>
        ))}
      </article>

      <a
        href={claudeLink(fmt(t.articles.prompt, { title: text.title }))}
        target="_blank"
        rel="noreferrer"
        className={cx(buttonClass("secondary"), "mt-6 w-full gap-1.5")}
      >
        <Sparkles className="size-4" /> {t.articles.ask}
      </a>

      {recipes.length > 0 && filter && (
        <Card className="mt-5 p-0">
          <div className="px-4 pt-4">
            <SectionTitle>{t.articles.recipes}</SectionTitle>
          </div>
          <ul className="divide-y divide-line">
            {recipes.map((rec) => (
              <li key={rec.slug}>
                <Link href={`/nutrition/recipes/ideas/${rec.slug}`} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-2/60">
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] leading-snug">{rec.name}</div>
                    {rec.protein !== null && (
                      <div className="num mt-0.5 text-xs text-muted">
                        {formatNumber(rec.protein, locale)} g {t.nutrients.protein_g}
                      </div>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="num text-sm">{rec.kcal !== null ? formatNumber(rec.kcal, locale) : "–"}</div>
                    <div className="text-[10px] text-faint">{t.recipeIdeas.kcalPerServing}</div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <Link href={`/nutrition/recipes?tab=ideas&f=${filter}`} className="flex items-center justify-center gap-1 border-t border-line px-4 py-3 text-sm text-accent">
            {t.articles.allRecipes} <ChevronRight className="size-4" />
          </Link>
        </Card>
      )}

      <section className="mt-6">
        <h2 className="mb-2 px-1 text-[15px] font-medium">{t.articles.more}</h2>
        <Card className="p-0">
          <ul className="divide-y divide-line">
            {next.map((a) => (
              <li key={a.slug}>
                <Link href={`/nutrition/recipes/wissen/${a.slug}`} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-2/60">
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] leading-snug">{a[locale].title}</div>
                    <div className="mt-0.5 text-xs text-muted">{fmt(t.articles.readTime, { n: a.minutes })}</div>
                  </div>
                  <ChevronRight className="size-4 text-faint" />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <p className="mt-4 px-1 text-[11px] leading-snug text-faint">{t.articles.disclaimer}</p>
    </Page>
  );
}
