"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  ChevronDown,
  Globe2,
  Check,
  SlidersHorizontal,
  X,
} from "lucide-react";

import type { StoreLanguage } from "@/lib/store-language";
import { getLocalizedProductText } from "@/lib/product-localization";

type ProductVariant = {
  _id?: string;
  size?: string;
  stock?: number;
  quantity?: number;
  price?: number | string;
  media?: string[];
};

export type MBGProduct = {
  _id: string;
  slug?: string;
  title: string;
  titleFr?: string;
  description?: string;
  descriptionFr?: string;
  media?: string[];
  category?: string;
  categoryFr?: string;
  price?: number | string;
  discountedPrice?: number | string;
  salePrice?: number | string;
  stock?: number;
  quantity?: number;
  sizes?: string[];
  variants?: ProductVariant[];
};

type Props = {
  products: MBGProduct[];
  lang: StoreLanguage;
};

type SortValue =
  | "featured"
  | "newest"
  | "price-asc"
  | "price-desc"
  | "name-asc";

type PriceRange = "all" | "under-50" | "50-100" | "over-100";
type Availability = "all" | "available";

type CategoryOption = {
  key: string;
  label: string;
  count: number;
};

const COPY = {
  en: {
    eyebrow: "MILOS BG / COLLECTION",
    pageTitle: "All Outfits",
    mantra: "GRIND UNTIL ACHIEVE",
    intro:
      "Artisan pieces shaped by basketball, progression and the discipline of moving from step 1 to step 5.",
    productSingular: "piece",
    productPlural: "pieces",
    results: "results",
    hideFilters: "Hide filters",
    showFilters: "Show filters",
    filters: "Filters",
    sortBy: "Sort by",
    featured: "Featured",
    newest: "Newest",
    priceLowHigh: "Price: Low to High",
    priceHighLow: "Price: High to Low",
    nameAZ: "Name: A → Z",
    categories: "Categories",
    availability: "Availability",
    allProducts: "All products",
    inStock: "In stock",
    price: "Shop by price",
    allPrices: "All prices",
    under50: "Under €50",
    between50And100: "€50 – €100",
    over100: "Over €100",
    size: "Size",
    activeFilters: "Active filters",
    clearFilters: "Clear filters",
    showProducts: "Show products",
    noProducts: "No products found",
    noProductsDescription:
      "No piece currently matches this selection. Change or clear a filter to continue exploring.",
    soldOut: "Sold out",
    viewProduct: "View product",
    other: "Other",
    language: "Language",
    closeFilters: "Close filters",
    collection: "Explore the collection",
    allCategories: "All outfits",
  },
  fr: {
    eyebrow: "MILOS BG / COLLECTION",
    pageTitle: "Toutes les tenues",
    mantra: "GRIND UNTIL ACHIEVE",
    intro:
      "Des pièces artisanales nourries par le basketball, la progression et la discipline d'avancer de l'étape 1 à l'étape 5.",
    productSingular: "pièce",
    productPlural: "pièces",
    results: "résultats",
    hideFilters: "Masquer les filtres",
    showFilters: "Afficher les filtres",
    filters: "Filtres",
    sortBy: "Trier par",
    featured: "Sélection",
    newest: "Nouveautés",
    priceLowHigh: "Prix : croissant",
    priceHighLow: "Prix : décroissant",
    nameAZ: "Nom : A → Z",
    categories: "Catégories",
    availability: "Disponibilité",
    allProducts: "Tous les produits",
    inStock: "En stock",
    price: "Rechercher par prix",
    allPrices: "Tous les prix",
    under50: "Moins de 50 €",
    between50And100: "50 € – 100 €",
    over100: "Plus de 100 €",
    size: "Taille",
    activeFilters: "Filtres actifs",
    clearFilters: "Effacer les filtres",
    showProducts: "Afficher les produits",
    noProducts: "Aucun produit trouvé",
    noProductsDescription:
      "Aucune pièce ne correspond à cette sélection. Modifie ou efface un filtre pour poursuivre l'exploration.",
    soldOut: "Épuisé",
    viewProduct: "Voir le produit",
    other: "Autres",
    language: "Langue",
    closeFilters: "Fermer les filtres",
    collection: "Explore la collection",
    allCategories: "Toutes les tenues",
  },
} satisfies Record<StoreLanguage, Record<string, string>>;

const SIZE_ORDER = ["M", "L", "S", "XS", "XL", "XXL"];

const normalize = (value?: string | null) =>
  (value ?? "").trim().toUpperCase();

const getNumber = (value?: number | string | null): number | null => {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;

  const parsed = Number(
    String(value)
      .replace(/\s/g, "")
      .replace(",", ".")
      .replace(/[^\d.-]/g, ""),
  );

  return Number.isFinite(parsed) ? parsed : null;
};

const getProductPrice = (product: MBGProduct) =>
  getNumber(product.discountedPrice) ??
  getNumber(product.salePrice) ??
  getNumber(product.price) ??
  0;

const getOriginalPrice = (product: MBGProduct) => {
  const current = getProductPrice(product);
  const base = getNumber(product.price);
  return base !== null && base > current ? base : null;
};

const formatPrice = (price: number, lang: StoreLanguage) =>
  new Intl.NumberFormat(lang === "fr" ? "fr-FR" : "en-IE", {
    style: "currency",
    currency: "EUR",
  }).format(price);

const getLocalizedTitle = (product: MBGProduct, lang: StoreLanguage) =>
  getLocalizedProductText(product, "title", lang);

const getCategoryKey = (product: MBGProduct) =>
  normalize(product.category || "OTHER");

const getLocalizedCategory = (product: MBGProduct, lang: StoreLanguage) =>
  getLocalizedProductText(product, "category", lang)?.trim() || COPY[lang].other;

const getProductSizes = (product: MBGProduct) => {
  const sizes = new Set<string>();

  product.sizes?.forEach((size) => {
    if (size) sizes.add(normalize(size));
  });

  product.variants?.forEach((variant) => {
    if (variant.size) sizes.add(normalize(variant.size));
  });

  return Array.from(sizes);
};

const getStock = (product: MBGProduct) => {
  if (typeof product.stock === "number") return product.stock;
  if (typeof product.quantity === "number") return product.quantity;

  if (product.variants?.length) {
    return product.variants.reduce(
      (total, variant) => total + (variant.stock ?? variant.quantity ?? 0),
      0,
    );
  }

  return null;
};

const getMainImage = (product: MBGProduct) => {
  const mainMedia = product.media?.find(Boolean);
  if (mainMedia) return mainMedia;

  const variantMedia = product.variants
    ?.flatMap((variant) => variant.media || [])
    .find(Boolean);

  return variantMedia || "/placeholder-product.png";
};

const getProductUrl = (product: MBGProduct, lang: StoreLanguage) => {
  const identifier = product.slug || product._id;
  return `/products/${encodeURIComponent(identifier)}?lang=${lang}`;
};

const ClientPage = ({ products, lang }: Props) => {
  const copy = COPY[lang];

  const [showFilters, setShowFilters] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [sort, setSort] = useState<SortValue>("featured");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedSizes, setSelectedSizes] = useState<string[]>([]);
  const [availability, setAvailability] = useState<Availability>("all");
  const [priceRange, setPriceRange] = useState<PriceRange>("all");

  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!mobileFiltersOpen) {
      if (dialog.open) dialog.close();
      return;
    }
    const desktop = window.matchMedia("(min-width: 1024px)");
    if (desktop.matches) {
      setMobileFiltersOpen(false);
      return;
    }
    if (!dialog.open) dialog.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleResize = (event: MediaQueryListEvent) => {
      if (event.matches) setMobileFiltersOpen(false);
    };
    desktop.addEventListener("change", handleResize);
    return () => {
      document.body.style.overflow = previousOverflow;
      desktop.removeEventListener("change", handleResize);
      if (dialog.open) dialog.close();
    };
  }, [mobileFiltersOpen]);

  const categories = useMemo(() => {
    const map = new Map<string, CategoryOption>();

    products.forEach((product) => {
      const key = getCategoryKey(product);
      const label = getLocalizedCategory(product, lang);
      const current = map.get(key);

      map.set(key, {
        key,
        label: current?.label || label,
        count: (current?.count || 0) + 1,
      });
    });

    return Array.from(map.values()).sort((a, b) =>
      a.label.localeCompare(b.label),
    );
  }, [products, lang]);

  const sizes = useMemo(() => {
    const allSizes = new Set<string>();

    products.forEach((product) => {
      getProductSizes(product).forEach((size) => allSizes.add(size));
    });

    const ordered = SIZE_ORDER.filter((size) => allSizes.has(size));
    const extras = Array.from(allSizes)
      .filter((size) => !SIZE_ORDER.includes(size))
      .sort();

    return [...ordered, ...extras];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const filtered = products.filter((product) => {
      const categoryKey = getCategoryKey(product);

      if (
        selectedCategories.length &&
        !selectedCategories.includes(categoryKey)
      ) {
        return false;
      }

      if (selectedSizes.length) {
        const productSizes = getProductSizes(product);
        const hasSelectedSize = selectedSizes.some((size) =>
          productSizes.includes(size),
        );

        if (!hasSelectedSize) return false;
      }

      if (availability === "available") {
        const stock = getStock(product);
        if (stock !== null && stock <= 0) return false;
      }

      const price = getProductPrice(product);

      if (priceRange === "under-50" && price >= 50) return false;
      if (priceRange === "50-100" && (price < 50 || price > 100)) return false;
      if (priceRange === "over-100" && price <= 100) return false;

      return true;
    });

    return [...filtered].sort((a, b) => {
      switch (sort) {
        case "price-asc":
          return getProductPrice(a) - getProductPrice(b);
        case "price-desc":
          return getProductPrice(b) - getProductPrice(a);
        case "name-asc":
          return getLocalizedTitle(a, lang).localeCompare(
            getLocalizedTitle(b, lang),
          );
        case "newest":
          return b._id.localeCompare(a._id);
        case "featured":
        default:
          return 0;
      }
    });
  }, [
    products,
    selectedCategories,
    selectedSizes,
    availability,
    priceRange,
    sort,
    lang,
  ]);

  const hasFilters =
    selectedCategories.length > 0 ||
    selectedSizes.length > 0 ||
    availability !== "all" ||
    priceRange !== "all";

  const clearFilters = () => {
    setSelectedCategories([]);
    setSelectedSizes([]);
    setAvailability("all");
    setPriceRange("all");
  };

  const toggleValue = (
    value: string,
    _values: string[],
    setValues: React.Dispatch<React.SetStateAction<string[]>>,
  ) => {
    setValues((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value],
    );
  };

  const resultLabel =
    filteredProducts.length === 1 ? copy.productSingular : copy.productPlural;

  const activeFilterCount =
    selectedCategories.length +
    selectedSizes.length +
    (availability !== "all" ? 1 : 0) +
    (priceRange !== "all" ? 1 : 0);

  const filterProps = {
    lang, categories, sizes, selectedCategories, setSelectedCategories,
    selectedSizes, setSelectedSizes, availability, setAvailability,
    priceRange, setPriceRange, toggleValue, hasFilters, clearFilters,
  };

  return (
    <main className="min-w-0 bg-mbg-white text-mbg-black">
      {/* EDITORIAL HERO */}
      <section aria-labelledby="outfits-title" className="relative isolate overflow-hidden bg-mbg-black text-mbg-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_100%_0%,#404040_0%,#000000_65%)] opacity-80" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 top-0 -z-10 h-72 w-72 rounded-full border border-white/10 md:h-96 md:w-96" />
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 top-8 -z-10 h-56 w-56 rounded-full border border-white/10 md:h-80 md:w-80" />
        <div className="px-4 pb-6 pt-4 sm:px-7 sm:pb-9 sm:pt-6 lg:px-10 lg:pb-11">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-mbg-white/80 sm:text-xs">
              <span aria-hidden="true" className="h-2 w-2 shrink-0 bg-mbg-green" />
              {copy.eyebrow}
            </p>
            <LanguageSwitch lang={lang} />
          </div>
          <div className="mt-6 grid items-end gap-4 text-center sm:mt-8 lg:grid-cols-[minmax(0,1.618fr)_minmax(0,1fr)] lg:gap-8 lg:text-left">
            <div className="min-w-0">
              <h1 id="outfits-title" className="break-words text-[clamp(2rem,7.2vw,4.5rem)] font-black uppercase leading-[0.94] tracking-[-0.045em] lg:text-[clamp(2.5rem,4vw,4.5rem)]">
                {copy.pageTitle}
              </h1>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-mbg-white/80 lg:justify-start">
                <span aria-hidden="true" className="h-0.5 w-7 bg-mbg-green" />
                {copy.mantra}
              </div>
            </div>
            <p className="mx-auto max-w-[42ch] text-sm font-medium leading-relaxed text-mbg-white/80 sm:text-base lg:mx-0 lg:border-l lg:border-white/20 lg:pl-6">
              {copy.intro}
            </p>
          </div>
          <div aria-hidden="true" className="mt-6 flex h-0.5 gap-1 sm:mt-8">
            {['bg-mbg-green', 'bg-white/20', 'bg-white/20', 'bg-white/20', 'bg-white/20'].map((color, i) => <span key={i} className={`flex-1 ${color}`} />)}
          </div>
        </div>
      </section>

      {/* QUICK CATEGORY NAVIGATION */}
      {categories.length > 0 && (
        <nav aria-label={copy.categories} className="border-b border-black/10 px-4 sm:px-7 lg:px-10">
          <div className="flex gap-2 overflow-x-auto py-3 [scrollbar-width:thin]">
            <button type="button" aria-pressed={!selectedCategories.length} onClick={() => setSelectedCategories([])} className={`min-h-11 shrink-0 rounded-sm border px-3 text-xs font-semibold uppercase tracking-wide focus-visible:[outline:2px_solid_#00821A] focus-visible:outline-offset-[-3px] ${!selectedCategories.length ? 'border-black bg-black text-white' : 'border-black/15 bg-white text-black hover:border-black'}`}>
              {copy.allCategories}
            </button>
            {categories.map((category) => {
              const active = selectedCategories.includes(category.key);
              return <button key={category.key} type="button" aria-pressed={active} onClick={() => toggleValue(category.key, selectedCategories, setSelectedCategories)} className={`flex min-h-11 shrink-0 items-center gap-2 rounded-sm border px-3 text-xs font-semibold uppercase tracking-wide focus-visible:[outline:2px_solid_#00821A] focus-visible:outline-offset-[-3px] ${active ? 'border-mbg-green bg-mbg-green text-white' : 'border-black/15 bg-white text-black hover:border-black'}`}>
                {category.label}<span className="text-[11px] tabular-nums opacity-80">{category.count}</span>
              </button>;
            })}
          </div>
        </nav>
      )}

      {/* CATALOGUE CONTROLS */}
      <section aria-label={copy.filters} className="border-b border-black/10 bg-white">
        <div className="flex flex-col gap-3 px-4 py-4 sm:px-7 lg:flex-row lg:items-center lg:justify-between lg:px-10">
          <div className="flex min-w-0 items-center justify-between gap-2">
            <p aria-live="polite" aria-atomic="true" className="text-sm font-semibold text-mbg-darkgrey">
              <span className="text-lg font-bold tabular-nums text-black">{filteredProducts.length}</span> {resultLabel}
              {hasFilters && <span className="ml-1 text-xs font-normal">/ {products.length}</span>}
            </p>
            {hasFilters && <button type="button" onClick={clearFilters} className="min-h-11 text-xs font-semibold text-mbg-green underline underline-offset-4 lg:hidden">{copy.clearFilters}</button>}
          </div>
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,1.618fr)] gap-2 sm:gap-3 lg:flex lg:items-center">
            <button type="button" aria-expanded={showFilters} aria-controls={showFilters ? 'desktop-outfit-filters' : undefined} onClick={() => setShowFilters(v => !v)} className="hidden min-h-12 items-center justify-center gap-2 rounded-sm border border-black bg-black px-4 text-xs font-semibold uppercase text-white transition-colors hover:bg-mbg-darkgrey focus-visible:[outline:2px_solid_#00821A] focus-visible:outline-offset-2 lg:flex">
              <SlidersHorizontal size={17} aria-hidden="true" />{showFilters ? copy.hideFilters : copy.showFilters}
              {activeFilterCount > 0 && <span className="rounded-sm bg-mbg-green px-1.5 py-0.5 tabular-nums">{activeFilterCount}</span>}
            </button>
            <button type="button" aria-haspopup="dialog" aria-expanded={mobileFiltersOpen} aria-controls="mobile-outfit-filters" onClick={() => setMobileFiltersOpen(true)} className="flex min-h-12 min-w-0 items-center justify-center gap-1.5 rounded-sm border border-black bg-black px-2 text-xs font-semibold uppercase text-white focus-visible:[outline:2px_solid_#00821A] focus-visible:outline-offset-2 lg:hidden">
              <SlidersHorizontal size={16} className="shrink-0" aria-hidden="true" />{copy.filters}
              {activeFilterCount > 0 && <span className="rounded-sm bg-mbg-green px-1 tabular-nums">{activeFilterCount}</span>}
            </button>
            <div className="relative min-w-0">
              <select aria-label={copy.sortBy} value={sort} onChange={(event) => setSort(event.target.value as SortValue)} className="min-h-12 w-full cursor-pointer appearance-none rounded-sm border border-black/25 bg-white py-2 pl-3 pr-8 text-base font-semibold text-black focus:border-mbg-green focus:[outline:1px_solid_#00821A] sm:text-sm lg:min-w-[180px]">
                <option value="featured">{copy.featured}</option>
                <option value="newest">{copy.newest}</option>
                <option value="price-asc">{copy.priceLowHigh}</option>
                <option value="price-desc">{copy.priceHighLow}</option>
                <option value="name-asc">{copy.nameAZ}</option>
              </select>
              <ChevronDown size={16} aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
            </div>
          </div>
        </div>
        {hasFilters && <ActiveFilters {...filterProps} />}
      </section>

      {/* CATALOGUE */}
      <section aria-label={copy.collection} className="px-4 pb-16 pt-5 sm:px-7 sm:pt-7 lg:px-10 lg:pb-24">
        <div className="flex items-start gap-6 xl:gap-8">
          {showFilters && (
            <aside id="desktop-outfit-filters" aria-label={copy.filters} className="hidden w-[22%] min-w-[180px] max-w-[250px] shrink-0 lg:block">
              <div className="border border-black/10 p-4">
                <div className="flex items-center justify-between gap-2 border-b border-black/10 pb-3">
                  <h2 className="text-sm font-bold uppercase tracking-wide">{copy.filters}</h2>
                  <SlidersHorizontal size={17} aria-hidden="true" />
                </div>
                <Filters {...filterProps} />
              </div>
            </aside>
          )}
          <div className="min-w-0 flex-1">
            {filteredProducts.length > 0 ? (
              <div className={filteredProducts.length === 1
                ? 'mx-auto grid w-full max-w-[420px] grid-cols-1'
                : 'grid grid-cols-1 gap-x-3 gap-y-6 min-[360px]:grid-cols-2 sm:gap-5 md:grid-cols-3 lg:grid-cols-[repeat(auto-fill,minmax(min(100%,190px),1fr))]'}>
                {filteredProducts.map((product, index) => <ProductCard key={product._id} product={product} lang={lang} index={index} single={filteredProducts.length === 1} />)}
              </div>
            ) : <EmptyState lang={lang} onClear={clearFilters} hasFilters={hasFilters} />}
          </div>
        </div>
      </section>

      {/* MOBILE FILTERS — native modal / keyboard focus management */}
      <dialog ref={dialogRef} id="mobile-outfit-filters" aria-labelledby="mobile-filter-title" onCancel={(event) => { event.preventDefault(); setMobileFiltersOpen(false); }} onClick={(event) => { if (event.target === event.currentTarget) { const rect = event.currentTarget.getBoundingClientRect(); if (event.clientY < rect.top || event.clientY > rect.bottom || event.clientX < rect.left || event.clientX > rect.right) setMobileFiltersOpen(false); } }} className="fixed inset-x-0 bottom-0 top-auto m-0 mx-auto max-h-[85dvh] w-full max-w-[560px] overflow-hidden rounded-t-sm border-0 bg-white p-0 text-black shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm">
        <div className="flex max-h-[85dvh] min-h-0 flex-col">
          <div className="shrink-0 border-b border-black/10 px-5 pb-3 pt-2">
            <div aria-hidden="true" className="mx-auto mb-2 h-1 w-9 rounded-sm bg-black/20" />
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 id="mobile-filter-title" className="text-xl font-bold uppercase tracking-tight">{copy.filters}</h2>
                <p className="text-sm text-mbg-darkgrey">{filteredProducts.length} {resultLabel}</p>
              </div>
              <button type="button" aria-label={copy.closeFilters} onClick={() => setMobileFiltersOpen(false)} className="grid h-11 w-11 shrink-0 place-items-center rounded-sm bg-black text-white focus-visible:[outline:2px_solid_#00821A] focus-visible:outline-offset-2"><X size={20} aria-hidden="true" /></button>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5"><Filters {...filterProps} /></div>
          <div className="shrink-0 border-t border-black/10 bg-white px-5 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
            <button type="button" onClick={() => setMobileFiltersOpen(false)} className="flex min-h-12 w-full items-center justify-between gap-3 rounded-sm bg-black px-4 text-sm font-semibold uppercase text-white transition-colors active:bg-mbg-green focus-visible:[outline:2px_solid_#00821A] focus-visible:outline-offset-2">
              <span>{copy.showProducts} ({filteredProducts.length})</span><ArrowUpRight size={19} aria-hidden="true" />
            </button>
          </div>
        </div>
      </dialog>
    </main>
  );
};

export default ClientPage;

type FiltersProps = {
  lang: StoreLanguage;
  categories: CategoryOption[];
  sizes: string[];
  selectedCategories: string[];
  setSelectedCategories: React.Dispatch<React.SetStateAction<string[]>>;
  selectedSizes: string[];
  setSelectedSizes: React.Dispatch<React.SetStateAction<string[]>>;
  availability: Availability;
  setAvailability: React.Dispatch<React.SetStateAction<Availability>>;
  priceRange: PriceRange;
  setPriceRange: React.Dispatch<React.SetStateAction<PriceRange>>;
  toggleValue: (
    value: string,
    _values: string[],
    setValues: React.Dispatch<React.SetStateAction<string[]>>,
  ) => void;
  hasFilters: boolean;
  clearFilters: () => void;
};

const Filters = ({
  lang,
  categories,
  sizes,
  selectedCategories,
  setSelectedCategories,
  selectedSizes,
  setSelectedSizes,
  availability,
  setAvailability,
  priceRange,
  setPriceRange,
  toggleValue,
  hasFilters,
  clearFilters,
}: FiltersProps) => {
  const copy = COPY[lang];

  return (
    <div>
      {!!categories.length && (
        <FilterAccordion label={copy.categories} defaultOpen>
          <div className="space-y-1">
            {categories.map((category) => {
              const active = selectedCategories.includes(category.key);

              return (
                <button
                  type="button"
                  key={category.key}
                  aria-pressed={active}
                  onClick={() =>
                    toggleValue(
                      category.key,
                      selectedCategories,
                      setSelectedCategories,
                    )
                  }
                  className={`group flex min-h-11 w-full items-center justify-between gap-2 rounded-sm px-1 py-2 text-left text-[13px] font-semibold uppercase tracking-[0.08em] transition-colors focus-visible:[outline:2px_solid_#00821A] ${
                    active ? "text-mbg-green" : "text-mbg-black hover:text-mbg-green"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span
                      className={`h-1.5 w-1.5 transition-transform ${
                        active
                          ? "scale-100 bg-mbg-green"
                          : "scale-0 bg-mbg-black group-hover:scale-100"
                      }`}
                    />
                    {category.label}
                  </span>

                  <span className="text-[10px] font-medium text-mbg-darkgrey">
                    {String(category.count).padStart(2, "0")}
                  </span>
                </button>
              );
            })}
          </div>
        </FilterAccordion>
      )}

      <FilterAccordion label={copy.availability} defaultOpen>
        <RadioOption
          active={availability === "all"}
          label={copy.allProducts}
          onClick={() => setAvailability("all")}
        />
        <RadioOption
          active={availability === "available"}
          label={copy.inStock}
          onClick={() => setAvailability("available")}
        />
      </FilterAccordion>

      <FilterAccordion label={copy.price}>
        <RadioOption
          active={priceRange === "all"}
          label={copy.allPrices}
          onClick={() => setPriceRange("all")}
        />
        <RadioOption
          active={priceRange === "under-50"}
          label={copy.under50}
          onClick={() => setPriceRange("under-50")}
        />
        <RadioOption
          active={priceRange === "50-100"}
          label={copy.between50And100}
          onClick={() => setPriceRange("50-100")}
        />
        <RadioOption
          active={priceRange === "over-100"}
          label={copy.over100}
          onClick={() => setPriceRange("over-100")}
        />
      </FilterAccordion>

      {!!sizes.length && (
        <FilterAccordion label={copy.size}>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {sizes.map((size) => {
              const active = selectedSizes.includes(size);

              return (
                <button
                  key={size}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    toggleValue(size, selectedSizes, setSelectedSizes)
                  }
                  className={`min-h-[44px] break-words rounded-sm border px-2 text-xs font-semibold uppercase tracking-[0.08em] transition-colors focus-visible:[outline:2px_solid_#00821A] ${
                    active
                      ? "border-mbg-black bg-mbg-black text-mbg-white"
                      : "border-mbg-black/15 bg-mbg-white text-mbg-black hover:border-mbg-black hover:bg-mbg-black/[0.03]"
                  }`}
                >
                  {size}
                </button>
              );
            })}
          </div>
        </FilterAccordion>
      )}

      {hasFilters && (
        <button
          type="button"
          onClick={clearFilters}
          className="mb-3 mt-6 flex w-full items-center justify-between border border-mbg-green px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-mbg-green transition-colors hover:bg-mbg-green hover:text-mbg-white"
        >
          {copy.clearFilters}
          <X size={14} />
        </button>
      )}
    </div>
  );
};

const FilterAccordion = ({
  label,
  children,
  defaultOpen = false,
}: {
  label: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) => {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-mbg-black/10">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="flex min-h-12 w-full items-center justify-between gap-2 py-3 text-left text-xs font-bold uppercase tracking-wide focus-visible:[outline:2px_solid_#00821A]"
      >
        {label}
        <ChevronDown
          size={15}
          className={`transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && <div className="space-y-1 pb-4">{children}</div>}
    </div>
  );
};

const RadioOption = ({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onClick}
    className="group flex min-h-11 w-full items-center justify-between rounded-sm py-2 text-left text-sm font-medium focus-visible:[outline:2px_solid_#00821A]"
  >
    <span className="flex items-center gap-3">
      <span
        className={`flex h-[18px] w-[18px] items-center justify-center border transition-colors ${
          active
            ? "border-mbg-black bg-mbg-black"
            : "border-mbg-black/25 group-hover:border-mbg-black"
        }`}
      >
        {active && <span className="h-1.5 w-1.5 bg-mbg-green" />}
      </span>
      {label}
    </span>
  </button>
);

const LanguageSwitch = ({ lang }: { lang: StoreLanguage }) => {
  const searchParams = useSearchParams();
  const copy = COPY[lang];
  const languageUrl = (target: StoreLanguage) => {
    const params = new URLSearchParams(searchParams?.toString() ?? "");
    params.set("lang", target);
    return `/products?${params.toString()}`;
  };
  return (
    <nav aria-label={copy.language} className="flex shrink-0 items-center gap-2">
      <Globe2 size={19} aria-hidden="true" className="text-white/80" />
      <span className="hidden text-xs font-medium text-white/80 sm:inline">{copy.language}</span>
      <div className="flex gap-1 rounded-sm border border-white/30 bg-black/50 p-1">
        {(["en", "fr"] as const).map((target) => (
          <Link key={target} href={languageUrl(target)} scroll={false} lang={target} hrefLang={target} aria-label={target === 'en' ? 'English' : 'Français'} aria-current={lang === target ? 'page' : undefined} className={`flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-sm px-2.5 text-sm font-bold uppercase transition-colors focus-visible:[outline:2px_solid_#FFFFFF] focus-visible:outline-offset-2 sm:min-w-[58px] ${lang === target ? 'bg-mbg-green text-white shadow-[0_0_14px_rgba(0,130,26,0.25)]' : 'text-white hover:bg-white/15'}`}>
            {lang === target && <Check size={13} aria-hidden="true" />}{target}
          </Link>
        ))}
      </div>
    </nav>
  );
};

const ProductCard = ({ product, lang, index, single }: {
  product: MBGProduct; lang: StoreLanguage; index: number; single: boolean;
}) => {
  const copy = COPY[lang];
  const image = getMainImage(product);
  const title = getLocalizedTitle(product, lang);
  const category = getLocalizedCategory(product, lang);
  const price = getProductPrice(product);
  const originalPrice = getOriginalPrice(product);
  const stock = getStock(product);

  return (
    <article className="group min-w-0">
      <Link href={getProductUrl(product, lang)} aria-label={`${copy.viewProduct}: ${title}, ${formatPrice(price, lang)}`} className="block h-full overflow-hidden rounded-sm border border-black/10 bg-white transition-colors hover:border-black/40 focus-visible:[outline:2px_solid_#00821A] focus-visible:outline-offset-4">
        <div className="relative aspect-[4/5] w-full overflow-hidden bg-mbg-black">
          <Image src={image} alt={title} fill sizes={single ? '(max-width: 480px) 100vw, 420px' : '(max-width: 359px) 100vw, (max-width: 1023px) 50vw, 33vw'} className="object-cover object-center motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-[1.035]" />
          <div className="absolute inset-x-2 top-2 flex flex-wrap items-start gap-1 sm:inset-x-3 sm:top-3">
            <span className="rounded-sm bg-black px-2 py-1.5 text-[10px] font-semibold tabular-nums text-white">{String(index + 1).padStart(2, '0')}</span>
            <span className="max-w-full break-words rounded-sm bg-white px-2 py-1.5 text-[10px] font-semibold uppercase text-black">{category}</span>
          </div>
          {stock !== null && stock <= 0 && <span className="absolute bottom-2 left-2 rounded-sm bg-black px-2 py-1.5 text-[10px] font-semibold uppercase text-white sm:bottom-3 sm:left-3">{copy.soldOut}</span>}
        </div>
        <div className={`p-3 ${single ? 'sm:p-5' : 'sm:p-4'}`}>
          <p className="text-[10px] font-medium uppercase tracking-wide text-mbg-darkgrey">{copy.mantra}</p>
          <div className={`mt-1 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 ${single ? 'sm:mt-2' : ''}`}>
            <h2 className={`min-w-0 break-words text-sm font-bold uppercase leading-tight ${single ? 'sm:text-xl' : 'sm:text-base'}`}>{title}</h2>
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <p className={`font-bold tabular-nums ${single ? 'text-lg sm:text-xl' : 'text-sm sm:text-base'} ${originalPrice !== null ? 'text-mbg-green' : 'text-black'}`}>{formatPrice(price, lang)}</p>
              {originalPrice !== null && <p className="text-xs tabular-nums text-mbg-darkgrey line-through">{formatPrice(originalPrice, lang)}</p>}
            </div>
          </div>
          <div className={`mt-3 flex min-h-11 items-center justify-between gap-2 border-t border-black/10 pt-2 text-xs font-semibold uppercase transition-colors group-hover:text-mbg-green ${single ? 'sm:mt-4' : ''}`}>
            <span className="min-w-0">{copy.viewProduct}</span><ArrowUpRight size={18} aria-hidden="true" className="shrink-0 text-mbg-green" />
          </div>
        </div>
      </Link>
    </article>
  );
};

const ActiveFilters = ({
  lang,
  categories,
  selectedCategories,
  setSelectedCategories,
  selectedSizes,
  setSelectedSizes,
  availability,
  setAvailability,
  priceRange,
  setPriceRange,
  clearFilters,
}: {
  lang: StoreLanguage;
  categories: CategoryOption[];
  selectedCategories: string[];
  setSelectedCategories: React.Dispatch<React.SetStateAction<string[]>>;
  selectedSizes: string[];
  setSelectedSizes: React.Dispatch<React.SetStateAction<string[]>>;
  availability: Availability;
  setAvailability: React.Dispatch<React.SetStateAction<Availability>>;
  priceRange: PriceRange;
  setPriceRange: React.Dispatch<React.SetStateAction<PriceRange>>;
  clearFilters: () => void;
}) => {
  const copy = COPY[lang];

  const removeCategory = (key: string) =>
    setSelectedCategories((current) => current.filter((item) => item !== key));

  const removeSize = (size: string) =>
    setSelectedSizes((current) => current.filter((item) => item !== size));

  const priceLabel =
    priceRange === "under-50"
      ? copy.under50
      : priceRange === "50-100"
        ? copy.between50And100
        : priceRange === "over-100"
          ? copy.over100
          : "";

  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-mbg-black/10 px-4 py-2 sm:px-7 lg:px-10">
      <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-mbg-darkgrey">
        {copy.activeFilters}
      </span>

      {selectedCategories.map((key) => {
        const category = categories.find((item) => item.key === key);
        if (!category) return null;

        return (
          <FilterChip key={key} label={category.label} onRemove={() => removeCategory(key)} />
        );
      })}

      {selectedSizes.map((size) => (
        <FilterChip key={size} label={size} onRemove={() => removeSize(size)} />
      ))}

      {availability === "available" && (
        <FilterChip label={copy.inStock} onRemove={() => setAvailability("all")} />
      )}

      {priceRange !== "all" && (
        <FilterChip label={priceLabel} onRemove={() => setPriceRange("all")} />
      )}

      <button
        type="button"
        onClick={clearFilters}
        className="ml-auto min-h-11 text-xs font-semibold uppercase tracking-wide text-mbg-green underline decoration-mbg-green/35 underline-offset-4"
      >
        {copy.clearFilters}
      </button>
    </div>
  );
};

const FilterChip = ({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) => (
  <button
    type="button"
    onClick={onRemove}
    className="flex min-h-11 items-center gap-2 rounded-sm border border-mbg-black/15 bg-mbg-white px-3 py-2 text-xs font-semibold uppercase tracking-wide transition-colors hover:border-mbg-black"
  >
    {label}
    <X size={11} />
  </button>
);

const EmptyState = ({
  lang,
  onClear,
  hasFilters,
}: {
  lang: StoreLanguage;
  onClear: () => void;
  hasFilters: boolean;
}) => {
  const copy = COPY[lang];

  return (
    <div className="flex min-h-[260px] flex-col items-start justify-center border-y border-mbg-black/10 px-1 py-16 md:px-10">
      <span className="mb-6 h-1.5 w-12 bg-mbg-green" />
      <p className="text-[clamp(2rem,5vw,4.5rem)] font-black uppercase leading-[0.9] tracking-[-0.045em]">
        {copy.noProducts}
      </p>
      <p className="mt-5 max-w-xl text-sm leading-7 text-mbg-darkgrey md:text-base">
        {copy.noProductsDescription}
      </p>

      {hasFilters && (
        <button
          type="button"
          onClick={onClear}
          className="mt-7 border border-mbg-black bg-mbg-black px-6 py-3.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-mbg-white transition-colors hover:bg-mbg-green hover:border-mbg-green"
        >
          {copy.clearFilters}
        </button>
      )}
    </div>
  );
};
