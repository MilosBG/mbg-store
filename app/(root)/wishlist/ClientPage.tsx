"use client";

import Container from "@/components/mbg-components/Container";
import ProductCard from "@/components/mbg-components/ProductCard";
import { GrindUntilAchieve, GrindUntilAchieve2 } from "@/images";
import type { Product, User } from "@/lib/types";
import { SignInButton, useUser } from "@clerk/nextjs";
import { ArrowRight, ArrowUpRight, Heart, LogIn, RotateCcw, AlertTriangle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Lang = "en" | "fr";
const LANG_STORAGE_KEY = "mbg.wishlist.lang";

const CONTENT = {
  en: {
    home: "Home",
    current: "Wishlist",
    language: "Language",
    shop: "Back to shop",
    kicker: "MILOS BG / MAKE IT YOUR LIKED OUTFITS",
    heroLine1: "YOUR",
    heroLine2: "WISHLIST.",
    heroDescription:
      "Keep the pieces that speak to you. Build your own selection, one outfit at a time.",
    saved: "Saved outfits",
    piece: "saved piece",
    pieces: "saved pieces",
    selection: "YOUR SELECTION",
    loading: "Loading your wishlist…",
    signedOutTitle: "YOUR WISHLIST STARTS HERE.",
    signedOutText: "Sign in to save your favorite outfits and find them again on your next visit.",
    signIn: "Sign in",
    emptyTitle: "MAKE IT YOUR LIKED OUTFITS.",
    emptyText:
      "Your wishlist is empty. Tap the heart on an outfit you like to keep it here for later.",
    explore: "Explore outfits",
    loadErrorTitle: "WE COULDN'T LOAD YOUR WISHLIST.",
    loadErrorText: "Something went wrong. Please try again.",
    retry: "Try again",
    noneAvailable: "No saved outfits are currently available to display.",
    unavailableOne: "One saved outfit could not be loaded.",
    unavailableMany: (count: number) => `${count} saved outfits could not be loaded.`,
    unavailableNote: "You can retry without losing your saved selection.",
    closing: "Five Chapters. One Journey.",
  },
  fr: {
    home: "Accueil",
    current: "Favoris",
    language: "Langue",
    shop: "Retour à la boutique",
    kicker: "MILOS BG / MAKE IT YOUR LIKED OUTFITS",
    heroLine1: "VOS",
    heroLine2: "FAVORIS.",
    heroDescription:
      "Gardez les pièces qui vous inspirent. Construisez votre propre sélection, une tenue à la fois.",
    saved: "Pièces favorites",
    piece: "pièce enregistrée",
    pieces: "pièces enregistrées",
    selection: "VOTRE SÉLECTION",
    loading: "Chargement de vos favoris…",
    signedOutTitle: "VOS FAVORIS COMMENCENT ICI.",
    signedOutText: "Connectez-vous pour enregistrer vos pièces préférées et les retrouver à votre prochaine visite.",
    signIn: "Se connecter",
    emptyTitle: "CRÉEZ VOTRE SÉLECTION.",
    emptyText:
      "Votre liste est vide. Appuyez sur le cœur d'une pièce qui vous plaît pour la retrouver ici.",
    explore: "Découvrir les pièces",
    loadErrorTitle: "IMPOSSIBLE DE CHARGER VOS FAVORIS.",
    loadErrorText: "Une erreur est survenue. Veuillez réessayer.",
    retry: "Réessayer",
    noneAvailable: "Aucune pièce favorite ne peut être affichée actuellement.",
    unavailableOne: "Une pièce enregistrée n'a pas pu être chargée.",
    unavailableMany: (count: number) => `${count} pièces enregistrées n'ont pas pu être chargées.`,
    unavailableNote: "Vous pouvez réessayer sans perdre votre sélection.",
    closing: "Cinq chapitres. Un parcours.",
  },
} as const;

const focusStyle =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00821A]";

const primaryButton =
  "group inline-flex min-h-11 items-center justify-center gap-2 border border-[#00821A] bg-[#00821A] px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.04em] text-white transition-colors hover:border-white hover:bg-white hover:text-black sm:px-5";

const secondaryButton =
  "inline-flex min-h-10 items-center justify-center gap-2 border border-white/20 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.04em] text-white/85 transition-colors hover:border-[#00821A] hover:text-white sm:px-4";

const gridClass =
  "grid min-w-0 grid-cols-2 items-start gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5";

function readLanguage(): Lang {
  const urlLang = new URLSearchParams(window.location.search).get("lang");
  if (urlLang === "en" || urlLang === "fr") return urlLang;

  try {
    return window.localStorage.getItem(LANG_STORAGE_KEY) === "fr" ? "fr" : "en";
  } catch {
    return "en";
  }
}

function useWishlistLanguage(): [Lang, (value: Lang) => void] {
  const [lang, setLang] = useState<Lang>("en");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => setLang(readLanguage());
    sync();
    setReady(true);
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const url = new URL(window.location.href);
    // Keep an explicit EN selection when switching back from FR.
    if (url.searchParams.get("lang") !== lang) {
      url.searchParams.set("lang", lang);
      window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
    }
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // The URL still keeps the preference if local storage is unavailable.
    }
  }, [lang, ready]);

  return [lang, setLang];
}

type AccountState =
  | { ownerId: string; status: "loading" | "error" }
  | { ownerId: string; status: "ready"; data: User };

type ProductsState = {
  ownerId: string;
  requestKey: string;
  retry: number;
  items: Map<string, Product>;
  pending: boolean;
  failedCount: number;
};

type ProductCache = {
  ownerId: string;
  items: Map<string, Product>;
};

function WishlistSkeleton({ count }: { count: number }) {
  return (
    <div aria-hidden="true" className={gridClass}>
      {Array.from({ length: Math.min(Math.max(count, 1), 5) }, (_, index) => (
        <div key={index} className="min-w-0 overflow-hidden rounded-sm border border-white/10 bg-[#111311] p-2 sm:p-3">
          <div className="aspect-[3/4] bg-white/[0.07] motion-safe:animate-pulse" />
          <div className="mt-3 h-3 w-3/4 bg-white/10 motion-safe:animate-pulse" />
          <div className="mt-2 h-2.5 w-1/3 bg-white/10 motion-safe:animate-pulse" />
        </div>
      ))}
    </div>
  );
}

export default function Wishlist() {
  const { user, isLoaded } = useUser();
  const userId = user?.id;
  const [lang, setLang] = useWishlistLanguage();
  const copy = CONTENT[lang];

  const [account, setAccount] = useState<AccountState | null>(null);
  const [accountRetry, setAccountRetry] = useState(0);
  const [products, setProducts] = useState<ProductsState | null>(null);
  const [productRetry, setProductRetry] = useState(0);
  const cacheRef = useRef<ProductCache | null>(null);

  // Only expose data associated with the current Clerk session.
  const activeAccount = isLoaded && userId && account?.ownerId === userId ? account : null;
  const signedInUser = activeAccount?.status === "ready" ? activeAccount.data : null;
  const accountReady = Boolean(signedInUser);

  // Keep the original API order and prevent duplicated cards.
  const wishlistIds = useMemo(
    () => Array.from(new Set((signedInUser?.wishlist ?? []).map(String))),
    [signedInUser?.wishlist],
  );
  const requestKey = JSON.stringify(wishlistIds);

  useEffect(() => {
    if (!isLoaded || !userId) {
      setAccount(null);
      return;
    }

    const controller = new AbortController();
    const ownerId = userId;
    setAccount({ ownerId, status: "loading" });

    async function getUser() {
      try {
        const res = await fetch("/api/users", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`[users_GET] ${res.status}`);

        const data = (await res.json()) as User;
        if (!data || !Array.isArray(data.wishlist)) {
          throw new Error("[users_GET] invalid wishlist response");
        }

        if (!controller.signal.aborted) {
          setAccount({ ownerId, status: "ready", data });
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("[users_GET]", error);
        setAccount({ ownerId, status: "error" });
      }
    }

    void getUser();
    return () => controller.abort();
  }, [isLoaded, userId, accountRetry]);

  useEffect(() => {
    if (!userId || !accountReady) {
      if (!userId || cacheRef.current?.ownerId !== userId) {
        cacheRef.current = null;
      }
      setProducts(null);
      return;
    }

    const ownerId = userId;
    const controller = new AbortController();
    const previous = cacheRef.current?.ownerId === ownerId ? cacheRef.current.items : undefined;
    const items = new Map<string, Product>();

    // Preserve already loaded cards when a favorite is removed.
    // The cache belongs exclusively to this account and selection.
    for (const id of wishlistIds) {
      const existing = previous?.get(id);
      if (existing) items.set(id, existing);
    }

    cacheRef.current = { ownerId, items: new Map(items) };
    const missingIds = wishlistIds.filter((id) => !items.has(id));

    setProducts({
      ownerId,
      requestKey,
      retry: productRetry,
      items: new Map(items),
      pending: missingIds.length > 0,
      failedCount: 0,
    });

    if (missingIds.length === 0) return () => controller.abort();

    async function getWishlistProducts() {
      const loaded = await Promise.all(
        missingIds.map(async (id) => {
          try {
            const res = await fetch(`/api/products/${encodeURIComponent(id)}`, {
              cache: "no-store",
              signal: controller.signal,
            });

            if (!res.ok) throw new Error(`[wishlist] ${id}: ${res.status}`);
            const product = (await res.json()) as Product;
            if (!product || !product._id) {
              throw new Error(`[wishlist] invalid product ${id}`);
            }

            return { id, product };
          } catch (error) {
            if (!controller.signal.aborted) console.error("[wishlist]", error);
            return null;
          }
        }),
      );

      if (controller.signal.aborted) return;

      let failedCount = 0;
      for (const entry of loaded) {
        if (entry) items.set(entry.id, entry.product);
        else failedCount++;
      }

      cacheRef.current = { ownerId, items: new Map(items) };
      setProducts({
        ownerId,
        requestKey,
        retry: productRetry,
        items: new Map(items),
        pending: false,
        failedCount,
      });
    }

    void getWishlistProducts();
    return () => controller.abort();
  }, [userId, accountReady, wishlistIds, requestKey, productRetry]);

  // Keep the existing ProductCard callback contract.
  const updateSignedInUser = useCallback((updatedUser: User) => {
    if (!userId || !Array.isArray(updatedUser?.wishlist)) return;

    setAccount((previous) =>
      previous?.ownerId === userId && previous.status === "ready"
        ? { ownerId: userId, status: "ready", data: updatedUser }
        : previous,
    );
  }, [userId]);

  const activeProducts = isLoaded && userId && products?.ownerId === userId ? products : null;
  const currentRequest =
    activeProducts !== null && activeProducts.requestKey === requestKey && activeProducts.retry === productRetry;
  const visibleProducts = wishlistIds.flatMap((id) => {
    const product = activeProducts?.items.get(id);
    return product ? [product] : [];
  });

  const signedOut = isLoaded && !userId;
  const accountPending =
    !isLoaded || Boolean(userId && (!activeAccount || activeAccount.status === "loading"));
  const accountFailed = Boolean(userId && activeAccount?.status === "error");
  const productsPending =
    accountReady && visibleProducts.length < wishlistIds.length && (!currentRequest || Boolean(activeProducts?.pending));
  const failedCount =
    accountReady && currentRequest && !activeProducts?.pending
      ? (activeProducts?.failedCount ?? 0)
      : 0;

  // The number in the hero must match the products actually rendered.
  // Stored references may point to deleted/unavailable products, or fail to load.
  // Keep the requested count separate for loading and empty-state decisions.
  const requestedCount = wishlistIds.length;
  const count = visibleProducts.length;
  const showCount = accountReady && (!productsPending || count > 0);
  const shopHref = `/products?lang=${lang}`;
  const homeHref = `/?lang=${lang}`;

  return (
    <main className="min-h-screen overflow-x-clip bg-[#080A08] font-kanit text-white selection:bg-[#00821A] selection:text-white">
      <Container className="min-w-0 pb-12 pt-4 sm:pb-20 sm:pt-6">
        {/* Same breadcrumb and language switch as the Contact page. */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5 border border-white/10 bg-white/[0.035] px-3 py-3 sm:px-5">
          <nav aria-label={lang === "fr" ? "Fil d'Ariane" : "Breadcrumb"} className="min-w-0 text-[10px] font-semibold uppercase tracking-[0.08em] sm:text-xs">
            <ol className="flex items-center gap-2 sm:gap-3">
              <li><Link href={homeHref} className={`text-white/60 transition-colors hover:text-white ${focusStyle}`}>{copy.home}</Link></li>
              <li aria-hidden="true" className="text-[#00821A]">/</li>
              <li aria-current="page" className="text-white">{copy.current}</li>
            </ol>
          </nav>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <div role="group" aria-label={copy.language} className="inline-flex border border-white/15 bg-black p-0.5">
              {(["en", "fr"] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={lang === value}
                  onClick={() => setLang(value)}
                  className={`min-h-9 min-w-10 px-2.5 text-[11px] font-black uppercase transition-colors sm:px-3 ${focusStyle} ${lang === value ? "bg-[#00821A] text-white" : "text-white/65 hover:bg-white/10 hover:text-white"}`}
                >
                  {value}
                </button>
              ))}
            </div>
            <Link href={shopHref} className={`${secondaryButton} ${focusStyle}`}>
              {copy.shop}<ArrowUpRight size={14} className="shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Editorial hero: black, green glow, and the brand signature. */}
        <header className="mbg-wishlist-enter relative isolate mb-6 overflow-hidden border border-white/10 bg-[#0D120E] px-4 py-8 sm:mb-8 sm:px-8 sm:py-12 lg:px-12 lg:py-14">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_85%_18%,rgba(0,130,26,0.18),transparent_58%)]" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-32 flex size-[270px] items-center justify-center rounded-full border border-white/10 sm:-right-24 sm:-top-36 sm:size-[420px]">
            <Image src={GrindUntilAchieve2} alt="" width={210} height={210} className="mbg-wishlist-float size-[105px] object-contain opacity-35 sm:size-[175px] sm:opacity-50" />
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-48 -right-24 size-[310px] rounded-full border border-[#00821A]/20 sm:size-[460px]" />

          <div className="relative z-10 grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(245px,.7fr)] lg:items-end lg:gap-10">
            <div className="min-w-0">
              <div className="mb-5 flex items-center gap-2.5 sm:mb-6 sm:gap-3">
                <span aria-hidden="true" className="h-[3px] w-7 shrink-0 bg-[#00821A] sm:w-9" />
                <span className="text-[9px] font-bold uppercase tracking-[0.12em] text-white/65 sm:text-[10px] sm:tracking-[0.19em]">{copy.kicker}</span>
              </div>

              <h1 className="text-[clamp(2rem,7vw,4.5rem)] font-black uppercase leading-[0.99] tracking-[-0.045em]">
                <span className="block text-white/90">{copy.heroLine1}</span>
                <span className="mt-1 block text-[#00821A] sm:mt-2">{copy.heroLine2}</span>
              </h1>
              <div aria-hidden="true" className="mt-5 h-px w-full max-w-lg bg-gradient-to-r from-[#00821A] via-white/20 to-transparent sm:mt-7" />
              <p className="mt-4 max-w-lg text-[13px] leading-6 text-white/75 sm:mt-5 sm:text-sm sm:leading-7">{copy.heroDescription}</p>
            </div>

            <div className="flex min-w-0 items-center gap-4 border border-white/15 bg-black/70 p-4 backdrop-blur-sm sm:p-5 lg:gap-5 lg:p-6">
              <div aria-hidden="true" className="flex size-11 shrink-0 items-center justify-center rounded-sm border border-[#00821A]/60 bg-[#00821A]/10 sm:size-14">
                <Heart size={23} className="text-[#00821A]" strokeWidth={2} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-white/65">{copy.saved}</p>
                <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1" aria-live="polite">
                  <span className="text-2xl font-black leading-none tabular-nums text-white sm:text-3xl">{showCount ? count : "—"}</span>
                  {showCount && <span className="text-[11px] text-white/65">{count === 1 ? copy.piece : copy.pieces}</span>}
                </div>
              </div>
            </div>
          </div>

          <div aria-hidden="true" className="absolute bottom-0 left-0 h-[3px] w-[24%] bg-[#00821A]" />
        </header>

        <section aria-labelledby="wishlist-selection-heading" aria-busy={accountPending || productsPending} className="min-h-[40vh]">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2 border-b border-white/10 pb-3 sm:mb-5 sm:pb-4">
            <h2 id="wishlist-selection-heading" className="text-lg font-extrabold uppercase leading-tight tracking-[-0.02em] sm:text-2xl">{copy.selection}</h2>
          </div>

          {accountPending ? (
            <div>
              <p role="status" className="mb-4 text-xs text-white/65">{copy.loading}</p>
              <WishlistSkeleton count={4} />
            </div>
          ) : signedOut ? (
            <div className="flex flex-col items-center border border-white/10 bg-[#111311] px-4 py-10 text-center sm:px-8 sm:py-14">
              <div className="mb-5 flex size-14 items-center justify-center rounded-sm border border-[#00821A]/45 bg-[#00821A]/10 sm:size-16">
                <Heart size={26} className="text-[#00821A]" aria-hidden="true" />
              </div>
              <h3 className="max-w-lg text-xl font-black uppercase leading-tight tracking-[-0.025em] sm:text-2xl">{copy.signedOutTitle}</h3>
              <p className="mt-3 max-w-md text-xs leading-6 text-white/65 sm:text-sm">{copy.signedOutText}</p>
              <SignInButton mode="modal">
                <button type="button" className={`mt-6 ${primaryButton} ${focusStyle}`}>
                  <LogIn size={16} aria-hidden="true" />{copy.signIn}
                </button>
              </SignInButton>
            </div>
          ) : accountFailed ? (
            <div role="alert" className="flex flex-col items-center border border-white/15 bg-[#111311] px-4 py-10 text-center sm:py-14">
              <AlertTriangle size={27} className="mb-4 text-[#BFBFBF]" aria-hidden="true" />
              <h3 className="text-lg font-black uppercase leading-tight sm:text-xl">{copy.loadErrorTitle}</h3>
              <p className="mt-3 text-xs leading-6 text-white/65 sm:text-sm">{copy.loadErrorText}</p>
              <button type="button" onClick={() => setAccountRetry((previous) => previous + 1)} className={`mt-5 ${secondaryButton} ${focusStyle}`}>
                <RotateCcw size={14} aria-hidden="true" />{copy.retry}
              </button>
            </div>
          ) : accountReady && requestedCount === 0 ? (
            <div className="relative isolate overflow-hidden border border-white/10 bg-[#111311] px-5 py-10 text-center sm:px-8 sm:py-16">
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(0,130,26,0.09),transparent_70%)]" />
              <div className="relative mx-auto flex max-w-xl flex-col items-center">
                <div className="mb-5 flex size-16 items-center justify-center rounded-full border border-[#00821A]/45 bg-black/40 sm:size-20">
                  <Heart size={30} className="text-[#00821A]" strokeWidth={1.6} aria-hidden="true" />
                </div>
                <h3 className="text-xl font-black uppercase leading-tight tracking-[-0.025em] sm:text-3xl">{copy.emptyTitle}</h3>
                <div aria-hidden="true" className="my-4 h-[2px] w-12 bg-[#00821A]" />
                <p className="max-w-sm text-xs leading-6 text-white/65 sm:text-sm">{copy.emptyText}</p>
                <Link href={shopHref} className={`mt-6 ${primaryButton} ${focusStyle}`}>
                  {copy.explore}<ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          ) : accountReady ? (
            <div className="min-w-0 space-y-4 sm:space-y-5">
              {visibleProducts.length > 0 && (
                <div className={gridClass}>
                  {visibleProducts.map((product) => (
                    <div key={product._id} className="min-w-0 [&>*]:max-w-full">
                      <ProductCard product={product} updateSignedInUser={updateSignedInUser} />
                    </div>
                  ))}
                </div>
              )}

              {productsPending && (
                <div role="status">
                  <p className="mb-3 text-xs text-white/65">{copy.loading}</p>
                  {visibleProducts.length === 0 && <WishlistSkeleton count={requestedCount} />}
                </div>
              )}

              {failedCount > 0 && (
                <div role="alert" className="flex flex-wrap items-center justify-between gap-3 border border-white/15 border-l-[3px] border-l-[#00821A] bg-[#111311] p-4 sm:p-5">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <AlertTriangle size={19} className="mt-0.5 shrink-0 text-[#BFBFBF]" aria-hidden="true" />
                    <div className="min-w-0">
                      {count === 0 && <p className="mb-1 text-xs font-bold text-white sm:text-sm">{copy.noneAvailable}</p>}
                      <p className="text-xs font-semibold text-white sm:text-sm">{failedCount === 1 ? copy.unavailableOne : copy.unavailableMany(failedCount)}</p>
                      <p className="mt-1 text-[11px] leading-5 text-white/60">{copy.unavailableNote}</p>
                    </div>
                  </div>
                  <button type="button" onClick={() => setProductRetry((previous) => previous + 1)} className={`${secondaryButton} ${focusStyle}`}>
                    <RotateCcw size={14} aria-hidden="true" />{copy.retry}
                  </button>
                </div>
              )}
            </div>
          ) : null}
        </section>

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border border-[#00821A]/35 bg-[#101711] px-4 py-4 sm:mt-10 sm:px-6 sm:py-5">
          <div className="flex min-w-0 items-center gap-3">
            <Image src={GrindUntilAchieve} alt="" width={36} height={36} className="size-8 shrink-0 object-contain sm:size-9" />
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-[0.12em] text-white">GRIND UNTIL ACHIEVE</p>
              <p className="mt-1 text-[11px] text-white/60">{copy.closing}</p>
            </div>
          </div>
          <Link href={shopHref} className={`${secondaryButton} ${focusStyle}`}>
            {copy.explore}<ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </footer>
      </Container>

      <style jsx global>{`
        @keyframes mbg-wishlist-entrance {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes mbg-wishlist-float-animation {
          0%, 100% { transform: translateY(0) rotate(-7deg); }
          50% { transform: translateY(8px) rotate(-4deg); }
        }
        .mbg-wishlist-enter { animation: mbg-wishlist-entrance 650ms cubic-bezier(.22,1,.36,1) both; }
        .mbg-wishlist-float { animation: mbg-wishlist-float-animation 9s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .mbg-wishlist-enter, .mbg-wishlist-float { animation: none; }
        }
      `}</style>
    </main>
  );
}
