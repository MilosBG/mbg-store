import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowDown, ArrowUpRight} from "lucide-react";
import { GiBasket } from "react-icons/gi";

import ChaptersTitle from "@/components/mbg-components/ChaptersTitle";
import Container from "@/components/mbg-components/Container";
import ProductCard from "@/components/mbg-components/ProductCard";
import { GrindUntilAchieve } from "@/images";
import { getChapterDetails } from "@/lib/actions/actions";
import { buildMetadata } from "@/lib/seo";
import type { Product } from "@/lib/types";

import ChapterLanguageSwitch from "./ChapterLanguageSwitch";

export const revalidate = 3600;

type Lang = "en" | "fr";
type Query = Record<string, string | string[] | undefined>;

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Query>;
};

type ChapterCopySource = {
  title?: unknown;
  titleFr?: unknown;
  description?: unknown;
  descriptionFr?: unknown;
};

const CONTENT = {
  en: {
    home: "Home",
    chapters: "Chapters",
    shop: "Back to shop",
    language: "Language",
    chapterNavigation: "Explore the five chapters",
    chapter: "Chapter",
    collection: "OUTFITS",
    outfit: "outfit",
    outfits: "outfits",
    discover: "Explore the outfits",
    emptyTitle: "CONTINUE YOUR JOURNEY.",
    emptyText: "There are no outfits to display in this chapter yet. Continue your journey through the other chapters.",
    otherChapters: "Explore other chapters",
    closing: "Five Chapters. One Journey.",
    fallbackTitle: "Chapter",
    fallbackDescription: "Discover the pieces that make up this Milos BG chapter.",
    metadataFallbackTitle: "Chapter",
    metadataFallbackDescription: "Explore Milos BG chapter collections and curated looks.",
    keywords: ["Milos BG chapters", "basketball clothing", "artisan clothing"],
  },
  fr: {
    home: "Accueil",
    chapters: "Chapitres",
    shop: "Retour à la boutique",
    language: "Langue",
    chapterNavigation: "Explorer les cinq chapitres",
    chapter: "Chapitre",
    collection: "LES PIÈCES",
    outfit: "pièce",
    outfits: "pièces",
    discover: "Découvrir les pièces",
    emptyTitle: "POURSUIVEZ VOTRE PARCOURS.",
    emptyText: "Aucune pièce n'est disponible dans ce chapitre pour le moment. Poursuivez votre parcours à travers les autres chapitres.",
    otherChapters: "Explorer les autres chapitres",
    closing: "Cinq chapitres. Un parcours.",
    fallbackTitle: "Chapitre",
    fallbackDescription: "Découvrez les pièces qui composent ce chapitre de Milos BG.",
    metadataFallbackTitle: "Chapitre",
    metadataFallbackDescription: "Explorez les collections et les pièces de chaque chapitre de Milos BG.",
    keywords: ["chapitres Milos BG", "vêtements de basketball", "vêtements artisanaux"],
  },
} as const;

type ChapterTheme = {
  number: number | null;
  surface: string;
  ink: string;
  title: string;
  titleShadow?: string;
};

// The stage retains each chapter's original, exact Milos BG color.
// The dark editorial panel is shared; its title color stays readable.
const THEMES: Record<string, ChapterTheme> = {
  grind: {
    number: 1,
    surface: "#000000",
    ink: "#FFFFFF",
    title: "#000000",
    titleShadow: "0 0 2px #00821A, 0 0 6px #00821A66",
  },
  resilience: {
    number: 2,
    surface: "#404040",
    ink: "#FFFFFF",
    title: "#404040",
  },
  consistency: {
    number: 3,
    surface: "#BFBFBF",
    ink: "#000000",
    title: "#BFBFBF",
  },
  focus: {
    number: 4,
    surface: "#00821A",
    ink: "#FFFFFF",
    title: "#00821A",
  },
  achieve: {
    number: 5,
    surface: "#FFFFFF",
    ink: "#000000",
    title: "#FFFFFF",
  },
};

const DEFAULT_THEME: ChapterTheme = {
  number: null,
  surface: "#000000",
  ink: "#FFFFFF",
  title: "#FFFFFF",
};

const focusStyle =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00821A]";

const secondaryButton =
  "inline-flex min-h-10 items-center justify-center gap-2 border border-white/20 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.04em] text-white/85 transition-colors hover:border-[#00821A] hover:text-white sm:px-4";

const gridClass =
  "grid min-w-0 grid-cols-2 items-start gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5";

function readLanguage(value: Query["lang"]): Lang {
  const language = Array.isArray(value) ? value[0] : value;
  return language === "fr" ? "fr" : "en";
}

function hasExplicitLanguage(value: Query["lang"]): boolean {
  const language = Array.isArray(value) ? value[0] : value;
  return language === "en" || language === "fr";
}

function chapterHref(path: string, query: Query, language?: Lang): string {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(query)) {
    if (typeof value === "string") {
      params.set(key, value);
    } else if (Array.isArray(value)) {
      for (const entry of value) params.append(key, entry);
    }
  }

  if (language) params.set("lang", language);

  const search = params.toString();
  return search ? `${path}?${search}` : path;
}

function readText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

// Render the description as safe text, without exposing rich-text markup.
// Paragraphs and line breaks stay readable if the admin stores HTML.
function descriptionText(value: unknown): string {
  return readText(value)
    .replace(/<br\s*\/?\s*>/gi, "\n")
    .replace(/<\/(?:p|div|li|h[1-6])\s*>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&(?:nbsp|#160);/gi, " ")
    .replace(/&(?:amp|#38);/gi, "&")
    .replace(/&(?:quot|#34);/gi, '"')
    .replace(/&(?:apos|#39|#039);/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\r\n?/g, "\n")
    .replace(/[\t ]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function localizedChapter(chapter: ChapterCopySource, lang: Lang) {
  const copy = CONTENT[lang];
  const originalTitle = readText(chapter.title);
  const frenchTitle = readText(chapter.titleFr);
  const originalDescription = descriptionText(chapter.description);
  const frenchDescription = descriptionText(chapter.descriptionFr);

  return {
    title: (lang === "fr" ? frenchTitle || originalTitle : originalTitle) || copy.fallbackTitle,
    description:
      (lang === "fr" ? frenchDescription || originalDescription : originalDescription) ||
      copy.fallbackDescription,
  };
}

function getChapterTheme(title: unknown, slug: string): ChapterTheme {
  const normalizedTitle = readText(title).toLowerCase();
  const normalizedSlug = slug.trim().toLowerCase();

  return (
    (Object.prototype.hasOwnProperty.call(THEMES, normalizedTitle) && THEMES[normalizedTitle]) ||
    (Object.prototype.hasOwnProperty.call(THEMES, normalizedSlug) && THEMES[normalizedSlug]) ||
    DEFAULT_THEME
  );
}

function chapterImage(value: unknown): string {
  return readText(value) || "/Grinder.png";
}

function uniqueProducts(items: Product[]): Product[] {
  const seen = new Set<string>();

  return items.filter((product) => {
    if (!product?._id) return false;
    const id = String(product._id);
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

/* -------------------------------------------------------------------------- */
/*                                  METADATA                                  */
/* -------------------------------------------------------------------------- */

export async function generateMetadata({
  params,
  searchParams,
}: PageProps): Promise<Metadata> {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const lang = readLanguage(query?.lang);
  const copy = CONTENT[lang];
  const path = `/chapters/${encodeURIComponent(slug)}`;

  try {
    const details = await getChapterDetails(slug);

    if (details?.title) {
      const localized = localizedChapter(details, lang);
      const cleanDescription = localized.description.replace(/\s+/g, " ").trim();

      const summary =
        cleanDescription.length > 155
          ? `${cleanDescription.slice(0, 152).trimEnd()}...`
          : cleanDescription;

      // Preserve the canonical chapter path, including legacy slug handling.
      const canonicalPath = details.slug
        ? `/chapters/${encodeURIComponent(details.slug)}`
        : path;

      return buildMetadata({
        title: lang === "fr" ? `Chapitre ${localized.title}` : `${localized.title} Chapter`,
        description: summary,
        path: canonicalPath,
        image: chapterImage(details.image),
        keywords: ["Milos BG", localized.title, ...copy.keywords],
      });
    }
  } catch (error) {
    console.error("Failed to build chapter metadata", error);
  }

  return buildMetadata({
    title: copy.metadataFallbackTitle,
    description: copy.metadataFallbackDescription,
    path,
    image: "/Grinder.png",
    keywords: ["Milos BG", copy.chapters],
    robotsIndex: false,
  });
}

/* -------------------------------------------------------------------------- */
/*                                    PAGE                                    */
/* -------------------------------------------------------------------------- */

export default async function ChapterDetails({ params, searchParams }: PageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const lang = readLanguage(query?.lang);
  const copy = CONTENT[lang];
  const chapterDetails = await getChapterDetails(slug);

  if (!chapterDetails) notFound();

  // Keep the language and any other query parameters on canonical redirects.
  if (chapterDetails.slug && slug !== chapterDetails.slug) {
    redirect(chapterHref(`/chapters/${encodeURIComponent(chapterDetails.slug)}`, query ?? {}));
  }

  const path = `/chapters/${encodeURIComponent(slug)}`;
  const localized = localizedChapter(chapterDetails, lang);
  const theme = getChapterTheme(chapterDetails.title, chapterDetails.slug || slug);
  const products = uniqueProducts(chapterDetails.products ?? []);
  const count = products.length;
  const countLabel = `${count} ${count === 1 ? copy.outfit : copy.outfits}`;
  const homeHref = `/?lang=${lang}`;
  const shopHref = `/products?lang=${lang}`;

  return (
    <main lang={lang} className="min-h-screen overflow-x-clip bg-[#080A08] font-kanit text-white selection:bg-[#00821A] selection:text-white">
      <Container className="min-w-0 pb-12 pt-4 sm:pb-20 sm:pt-6">
        {/* Breadcrumb and EN/FR control, shared visual language with Contact/Wishlist. */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5 border border-white/10 bg-white/[0.035] px-3 py-3 sm:px-5">
          <nav aria-label={lang === "fr" ? "Fil d'Ariane" : "Breadcrumb"} className="min-w-0 text-[10px] font-semibold uppercase tracking-[0.08em] sm:text-xs">
            <ol className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 sm:gap-x-3">
              <li><Link href={homeHref} className={`text-white/60 transition-colors hover:text-white ${focusStyle}`}>{copy.home}</Link></li>
              <li aria-hidden="true" className="text-[#00821A]">/</li>
              <li><a href="#chapter-navigation" className={`text-white/60 transition-colors hover:text-white ${focusStyle}`}>{copy.chapters}</a></li>
              <li aria-hidden="true" className="text-[#00821A]">/</li>
              <li aria-current="page" className="min-w-0 break-words text-white">{localized.title}</li>
            </ol>
          </nav>

          <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            <ChapterLanguageSwitch
              language={lang}
              label={copy.language}
              pagePath={path}
              explicitLanguage={hasExplicitLanguage(query?.lang)}
              enHref={chapterHref(path, query ?? {}, "en")}
              frHref={chapterHref(path, query ?? {}, "fr")}
            />
            <Link href={shopHref} className={`${secondaryButton} ${focusStyle}`}>
              {copy.shop}<ArrowUpRight size={14} className="shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Keep the existing five-chapter navigation and its original light surface. */}
        <section id="chapter-navigation" aria-label={copy.chapterNavigation} className="mb-4 min-w-0 scroll-mt-24 border border-white/15 bg-white px-2 py-1 text-black sm:mb-5 sm:px-3">
          <ChaptersTitle activeChapterId={chapterDetails._id} />
        </section>

        {/* Each chapter keeps its own original image and exact color. */}
        <header className="relative isolate mb-6 overflow-hidden border border-white/10 bg-[#0D120E] sm:mb-8">
          <div className="relative grid min-w-0 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)]">
            <div
              className="relative isolate flex min-w-0 items-center justify-center overflow-hidden border-b border-black/15 lg:border-b-0 lg:border-r lg:border-white/10"
              style={{ backgroundColor: theme.surface, color: theme.ink }}
            >
              <div aria-hidden="true" className="pointer-events-none absolute -left-20 -top-32 size-[280px] rounded-full border border-current opacity-10 sm:size-[420px]" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-48 -right-24 size-[340px] rounded-full border border-current opacity-10 sm:size-[480px]" />

              <div className="relative z-10 h-[200px] w-full sm:h-[250px] lg:h-[300px]">
                <Image
                  src={chapterImage(chapterDetails.image)}
                  alt={lang === "fr" ? `Chapitre ${localized.title}` : `${localized.title} Chapter`}
                  fill
                  priority
                  sizes="(min-width: 1280px) 600px, (min-width: 1024px) 50vw, 100vw"
                  className="object-contain"
                />
              </div>

              <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-current opacity-15" />
            </div>

            {/* Editorial detail panel: original title and description, not replaced by generic copy. */}
            <div className="relative isolate flex min-w-0 flex-col justify-center overflow-hidden px-4 py-7 sm:px-7 sm:py-9 lg:px-9 lg:py-11">
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_95%_0%,rgba(0,130,26,0.18),transparent_65%)]" />
              <div aria-hidden="true" className="pointer-events-none absolute -right-28 -top-44 -z-10 size-[360px] rounded-full border border-white/[0.07]" />
              <div className="mb-4 flex flex-wrap items-center gap-2.5 sm:mb-5">
                <span aria-hidden="true" className="h-[3px] w-8 shrink-0 bg-[#00821A]" />
                <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/65">
                  MILOS BG / {copy.chapter}{theme.number !== null ? ` ${String(theme.number).padStart(2, "0")} / 05` : ""}
                </span>
              </div>

              <h1 className="break-words text-[clamp(2rem,6.1vw,4.2rem)] font-black uppercase leading-[1.03] tracking-[-0.045em]" style={{ color: theme.title, textShadow: theme.titleShadow, overflowWrap: "anywhere" }}>
                {localized.title}
              </h1>

              <div aria-hidden="true" className="mt-4 flex h-px w-full max-w-sm sm:mt-5">
                <div className="w-16 shrink-0 bg-[#00821A]" />
                <div className="flex-1 bg-gradient-to-r from-white/25 to-transparent" />
              </div>

              <p className="mt-4 max-w-xl whitespace-pre-line break-words text-[13px] leading-6 text-white/75 sm:mt-5 sm:text-sm sm:leading-7">
                {localized.description}
              </p>

              {count > 0 && (
                <div className="mt-6 flex flex-wrap items-center gap-3 sm:mt-7">
                  <a
                    href="#chapter-outfits"
                    className={`group inline-flex min-h-11 items-center justify-center gap-2 border border-[#00821A] bg-[#00821A] px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.04em] text-white transition-colors hover:border-white hover:bg-white hover:text-black sm:px-5 ${focusStyle}`}
                  >
                    {copy.discover}<ArrowDown size={15} className="shrink-0 transition-transform group-hover:translate-y-0.5" aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
          </div>

          <div aria-hidden="true" className="absolute bottom-0 left-0 z-20 h-[3px] w-[24%] bg-[#00821A]" />
        </header>

        {/* The collection count always corresponds to the rendered product cards. */}
        <section id="chapter-outfits" aria-labelledby="chapter-outfits-heading" className="min-h-[35vh] min-w-0 scroll-mt-24">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3 sm:mb-5 sm:pb-4">
            <h2 id="chapter-outfits-heading" className="text-lg font-extrabold uppercase leading-tight tracking-[-0.02em] !text-white sm:text-2xl">
              {copy.collection}
            </h2>
            <div className="flex shrink-0 items-center gap-2 border border-white/10 bg-white/[0.035] px-3 py-2">
              <GiBasket size={15} className="text-[#00821A]" aria-hidden="true" />
              <span className="text-[11px] font-bold uppercase tabular-nums text-white">{countLabel}</span>
            </div>
          </div>

          {count > 0 ? (
            <div className={gridClass}>
              {products.map((product) => (
                <div key={product._id} className="min-w-0 [&>*]:max-w-full">
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          ) : (
            <div className="relative isolate overflow-hidden border border-white/10 bg-[#111311] px-5 py-10 text-center sm:px-8 sm:py-14">
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,130,26,0.09),transparent_70%)]" />
              <div className="relative mx-auto flex max-w-xl flex-col items-center">
                <div className="mb-5 flex size-14 items-center justify-center rounded-full border border-[#00821A]/45 bg-black/40 sm:size-16">
                  <GiBasket size={25} className="text-[#00821A]" aria-hidden="true" />
                </div>
                <h3 className="text-lg font-black uppercase leading-tight tracking-[-0.025em] !text-white sm:text-2xl">{copy.emptyTitle}</h3>
                <p className="mt-3 max-w-sm text-xs leading-6 text-white/65 sm:text-sm">{copy.emptyText}</p>
                <a href="#chapter-navigation" className={`mt-5 ${secondaryButton} ${focusStyle}`}>
                  {copy.otherChapters}<ArrowUpRight size={14} aria-hidden="true" />
                </a>
              </div>
            </div>
          )}
        </section>

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border border-[#00821A]/35 bg-[#101711] px-4 py-4 sm:mt-10 sm:px-6 sm:py-5">
          <div className="flex min-w-0 items-center gap-3">
            <Image src={GrindUntilAchieve} alt="" width={36} height={36} className="size-8 shrink-0 object-contain sm:size-9" />
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-[0.12em] text-white">GRIND UNTIL ACHIEVE</p>
              <p className="mt-1 text-[11px] text-white/60">{copy.closing}</p>
            </div>
          </div>
          <a href="#chapter-navigation" className={`${secondaryButton} ${focusStyle}`}>
            {copy.otherChapters}<ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </footer>
      </Container>
    </main>
  );
}
