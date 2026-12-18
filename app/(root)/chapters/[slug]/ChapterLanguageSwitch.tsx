"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

type Lang = "en" | "fr";

const LANG_STORAGE_KEY = "mbg.chapters.lang";

type Props = {
  language: Lang;
  label: string;
  pagePath: string;
  explicitLanguage: boolean;
  enHref: string;
  frHref: string;
};

function saveLanguage(language: Lang) {
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, language);
  } catch {
    // The URL remains the source of truth when storage is disabled.
  }
}

export default function ChapterLanguageSwitch({
  language,
  label,
  pagePath,
  explicitLanguage,
  enHref,
  frHref,
}: Props) {
  const router = useRouter();

  useEffect(() => {
    // The server-rendered locale follows the URL. If ChaptersTitle links do
    // not carry lang, restore the preference when the next chapter opens.
    if (explicitLanguage) {
      saveLanguage(language);
      return;
    }

    try {
      const stored = window.localStorage.getItem(LANG_STORAGE_KEY);

      if ((stored === "en" || stored === "fr") && stored !== language) {
        const url = new URL(window.location.href);
        url.searchParams.set("lang", stored);
        router.replace(`${url.pathname}${url.search}${url.hash}`, { scroll: false });
      }
    } catch {
      // English remains the default if local storage is unavailable.
    }
  }, [router, pagePath, explicitLanguage, language]);

  const options = [
    { value: "en", href: enHref, name: "English" },
    { value: "fr", href: frHref, name: "Français" },
  ] as const;

  return (
    <div role="group" aria-label={label} className="inline-flex border border-white/15 bg-black p-0.5">
      {options.map(({ value, href, name }) => (
        <Link
          key={value}
          href={href}
          replace
          scroll={false}
          lang={value}
          aria-label={name}
          aria-current={language === value ? "true" : undefined}
          onClick={() => saveLanguage(value)}
          className={`inline-flex min-h-9 min-w-10 items-center justify-center px-2.5 text-[11px] font-black uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00821A] sm:px-3 ${language === value ? "bg-[#00821A] text-white" : "text-white/65 hover:bg-white/10 hover:text-white"}`}
        >
          {value}
        </Link>
      ))}
    </div>
  );
}
