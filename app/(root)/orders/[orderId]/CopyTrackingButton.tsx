"use client";

import { Check, Copy, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";

type Props = {
  value: string;
  language: "en" | "fr";
};

type CopyStatus = "idle" | "copied" | "failed";

const COPY = {
  en: {
    copy: "Copy",
    copied: "Copied!",
    retry: "Retry",
    label: "Copy the tracking number or link",
    success: "Tracking information copied to the clipboard.",
    failure: "Copy failed. Select and copy the tracking information manually, or try again.",
  },
  fr: {
    copy: "Copier",
    copied: "Copié !",
    retry: "Réessayer",
    label: "Copier le numéro ou le lien de suivi",
    success: "Suivi copié dans le presse-papiers.",
    failure: "Échec de la copie. Sélectionnez le suivi pour le copier manuellement ou réessayez.",
  },
} as const;

async function copyTracking(value: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
    // Try the fallback if the browser blocks the Clipboard API.
  }

  const previousFocus = document.activeElement;
  const textarea = document.createElement("textarea");
  textarea.value = value;
  textarea.readOnly = true;
  textarea.style.position = "fixed";
  textarea.style.top = "0";
  textarea.style.left = "0";
  textarea.style.opacity = "0";
  textarea.style.width = "1px";
  textarea.style.height = "1px";
  textarea.style.fontSize = "16px";

  try {
    document.body.appendChild(textarea);
    textarea.focus({ preventScroll: true });
    textarea.select();
    textarea.setSelectionRange(0, value.length);
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    textarea.remove();
    if (previousFocus instanceof HTMLElement) {
      previousFocus.focus({ preventScroll: true });
    }
  }
}

export default function CopyTrackingButton({ value, language }: Props) {
  const t = COPY[language];
  const [status, setStatus] = useState<CopyStatus>("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timeout = window.setTimeout(() => setStatus("idle"), 3000);
    return () => window.clearTimeout(timeout);
  }, [status]);

  async function handleCopy() {
    const copied = await copyTracking(value);
    setStatus(copied ? "copied" : "failed");
  }

  const label = status === "copied" ? t.copied : status === "failed" ? t.retry : t.copy;
  const feedback = status === "copied" ? t.success : status === "failed" ? t.failure : "";

  return (
    <>
      <button
        type="button"
        onClick={() => void handleCopy()}
        aria-label={feedback || t.label}
        title={feedback || t.label}
        className={`inline-flex min-h-10 items-center justify-center gap-[6px] rounded-sm border px-[13px] text-[10px] font-bold uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00821A] sm:min-h-11 sm:text-[11px] ${
          status === "copied"
            ? "border-[#00821A] bg-[#00821A]/10 text-[#00821A]"
            : "border-[#c6cec8] bg-white text-[#111715] hover:border-[#00821A] hover:text-[#00821A]"
        }`}
      >
        {status === "copied" ? (
          <Check size={14} aria-hidden="true" />
        ) : status === "failed" ? (
          <RotateCcw size={14} aria-hidden="true" />
        ) : (
          <Copy size={14} aria-hidden="true" />
        )}
        {label}
      </button>
      <span role="status" aria-live="polite" className="sr-only">{feedback}</span>
    </>
  );
}
