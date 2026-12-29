"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { GrindUntilAchieve } from "@/images";
import {
  WELCOME_DEFAULTS as defaults,
  socialLink,
  storePath,
} from "@/lib/welcome-settings";
import type { WelcomePublic } from "@/lib/welcome";
import { socialIcons } from "./SocialIcons";
import styles from "./WelcomePopup.module.css";

type Language = "en" | "fr";
type Props = { config: WelcomePublic | null; lang: Language };

function destination(raw: string, lang: Language) {
  const url = new URL(
    storePath(raw) ?? defaults.ctaHref,
    "https://milos-bg.com",
  );
  url.searchParams.set("lang", lang);
  // Keep the link relative when testing another deployment.
  return url.pathname.replace(/^\/+/, "/") + url.search + url.hash;
}

export default function WelcomePopup({ config, lang }: Props) {
  if (!config?.enabled) return null;
  return <Welcome key={config.revision} config={config} lang={lang} />;
}

function Welcome({ config, lang }: { config: WelcomePublic; lang: Language }) {
  const [shown, setShown] = useState(false);
  const [copy, setCopy] = useState<"idle" | "ok" | "error">("idle");
  const modal = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const code = useRef<HTMLElement>(null);
  const storageKey = `mbg-welcome-dismissed-${config.revision || "v1"}`;

  useEffect(() => {
    let timer: number;
    function openWhenReady() {
      try {
        if (window.sessionStorage.getItem(storageKey)) return;
      } catch {
        /* Storage can be disabled. */
      }
      // Never interrupt the splash screen or another active modal.
      const overlays = document.querySelectorAll<HTMLElement>(
        ".splash-logo, dialog[open], [role='dialog'][aria-modal='true']:not([hidden])",
      );
      const blocked = Array.from(overlays).some(
        (item) =>
          item.getClientRects().length > 0 &&
          getComputedStyle(item).visibility !== "hidden",
      );
      if (blocked) {
        timer = window.setTimeout(openWhenReady, 250);
        return;
      }
      setShown(true);
    }
    timer = window.setTimeout(openWhenReady, config.delayMs);
    return () => window.clearTimeout(timer);
  }, [config.delayMs, storageKey]);

  useEffect(() => {
    const el = modal.current;
    if (!shown || !el) return;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    el.showModal();
    document.body.style.overflow = "hidden";
    closeButton.current?.focus({ preventScroll: true });
    return () => {
      if (el.open) el.close();
      document.body.style.overflow = overflow;
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus({ preventScroll: true });
    };
  }, [shown]);

  useEffect(() => {
    if (copy === "idle") return;
    const timeout = window.setTimeout(() => setCopy("idle"), 3000);
    return () => window.clearTimeout(timeout);
  }, [copy]);

  function dismiss() {
    try {
      window.sessionStorage.setItem(storageKey, "1");
    } catch {
      /* Optional. */
    }
    setShown(false);
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(config.promoCode);
      setCopy("ok");
    } catch {
      const selection = window.getSelection();
      if (code.current && selection) selection.selectAllChildren(code.current);
      setCopy("error");
    }
  }

  if (!shown) return null;

  const fr = lang === "fr";
  const title =
    (fr ? config.titleFr : config.titleEn) ||
    config.titleEn ||
    (fr ? defaults.titleFr : defaults.titleEn);
  // Match both the old all-caps settings and the current bilingual defaults.
  const greeting =
    /^(welcome\s+to|bienvenue\s+chez)\s+milos\s+bg(?:\s*®)?([.!…]?)$/i.exec(
      title.trim(),
    );
  const frenchGreeting = greeting?.[1].toLowerCase().startsWith("bienvenue");
  const message = (fr && config.messageFr) || config.messageEn;
  const offer = (fr && config.promoFr) || config.promoEn;
  const cta =
    (fr && config.ctaLabelFr) ||
    config.ctaLabelEn ||
    (fr ? defaults.ctaLabelFr : defaults.ctaLabelEn);
  const networks = socialLink.filter(({ key }) => config[key]);
  const copyText =
    copy === "ok" ? (fr ? "Copié !" : "Copied!") : fr ? "Copier" : "Copy";

  return (
    <dialog
      ref={modal}
      id="mbg-welcome-dialog"
      className={styles.dialog}
      lang={lang}
      aria-labelledby="mbg-welcome-title"
      aria-describedby={message ? "mbg-welcome-body" : undefined}
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) dismiss();
      }}
    >
      <div className={styles.surface}>
        <button
          type="button"
          ref={closeButton}
          className={styles.close}
          onClick={dismiss}
          aria-label={
            fr ? "Fermer la fenêtre de bienvenue" : "Close welcome popup"
          }
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M5 5l14 14M19 5 5 19" />
          </svg>
        </button>
        <div className={styles.scroll}>
          <div className={styles.hero}>
            <div className={styles.photo} aria-hidden="true">
              <Image
                src="/grind/periwinkle-badge-bg.png"
                alt=""
                fill
                sizes="(max-width: 650px) 100vw, 600px"
              />
            </div>
            <div className={styles.signature}>
              <Image src={GrindUntilAchieve} width={22} height={22} alt="" />
              <span>Grind Until Achieve</span>
            </div>
            <h2 id="mbg-welcome-title" className={styles.title}>
              {greeting ? (
                <>
                  <span
                    className={styles.greeting}
                    lang={frenchGreeting ? "fr" : "en"}
                  >
                    {frenchGreeting ? "BIENVENUE CHEZ" : "WELCOME TO"}
                  </span>{" "}
                  <span className={styles.brand}>
                    Milos BG<sup className="text-[9px] font-normal">®</sup>
                    {greeting[2]}
                  </span>
                </>
              ) : (
                title
              )}
            </h2>
            {message && (
              <p id="mbg-welcome-body" className={styles.message}>
                {message}
              </p>
            )}
          </div>
          <div className={styles.body}>
            {networks.length > 0 && (
              <nav
                className={styles.networks}
                aria-label={fr ? "Réseaux sociaux" : "Social media"}
              >
                <p className={styles.label}>
                  {fr ? "Suis l’aventure" : "Follow the journey"}
                </p>
                <div className={styles.links}>
                  {networks.map(({ key, name }) => {
                    const Icon = socialIcons[key];
                    return (
                      <a
                        key={key}
                        href={config[key]}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.network}
                        aria-label={
                          name + (fr ? " (nouvel onglet)" : " (new tab)")
                        }
                      >
                        <Icon size={25} aria-hidden="true" />
                        <span>{name}</span>
                      </a>
                    );
                  })}
                </div>
              </nav>
            )}
            {(offer || config.promoCode) && (
              <div className={styles.offer}>
                {offer && <p>{offer}</p>}
                {config.promoCode && (
                  <div className={styles.code}>
                    <code ref={code}>{config.promoCode}</code>
                    <button type="button" onClick={copyCode} aria-live="polite">
                      {copyText}
                    </button>
                  </div>
                )}
                {copy === "error" && (
                  <p role="status">
                    {fr
                      ? "Copie le code sélectionné."
                      : "Copy the selected code."}
                  </p>
                )}
              </div>
            )}
            <Link
              href={destination(config.ctaHref, lang)}
              onClick={dismiss}
              className={styles.cta}
            >
              <span>{cta}</span>
              <svg
                width="21"
                height="21"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 12h17m-7-7 7 7-7 7" />
              </svg>
            </Link>
            <button type="button" onClick={dismiss} className={styles.skip}>
              {fr ? "Continuer sur l’accueil" : "Stay on the homepage"}
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
