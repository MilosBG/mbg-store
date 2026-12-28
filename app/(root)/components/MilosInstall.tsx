"use client";

import { useEffect, useId, useRef, useState } from "react";

type Locale = "fr" | "en";
type Device = "android" | "ios" | "desktop";
type Props = {
  /** Passe la langue active de la boutique. */
  lang?: Locale;
  /** Classe du conteneur externe, par exemple "mx-auto my-6". */
  className?: string;
};
type InstallChoice = { outcome: "accepted" | "dismissed" };
type InstallPrompt = Event & {
  prompt: () => Promise<InstallChoice | void>;
  userChoice?: Promise<InstallChoice>;
};
type InstallNavigator = Navigator & {
  standalone?: boolean;
  install?: () => Promise<unknown>;
};

const copy = {
  fr: {
    description: "Tes tenues et tes commandes à portée de main.",
    install: "Installer l’app",
    pending: "Confirmation…",
    title: "Installer Milos BG",
    close: "Fermer le guide",
    device: "Choisir un appareil",
    desktopLabel: "Ordinateur",
    android: [
      <>Dans Chrome, ouvre <b>milos-bg.com</b> puis touche le menu <b>⋮</b> de la barre d’adresse.</>,
      <>Choisis <b>Installer et créer un raccourci</b>, puis <b>Installer la page en tant qu’appli</b>.</>,
      <>Confirme avec <b>Installer</b>. Tu retrouveras Milos BG parmi tes applications.</>,
    ],
    ios: [
      <>Ouvre <b>milos-bg.com</b> dans Safari, puis touche <b>Partager</b> dans la barre d’outils ou le menu.</>,
      <>Sélectionne <b>Sur l’écran d’accueil</b>.</>,
      <>Active <b>Ouvrir comme app web</b> si l’option apparaît, puis touche <b>Ajouter</b>.</>,
    ],
    desktop: [
      <>Ouvre <b>milos-bg.com</b> dans Chrome, puis clique sur le menu <b>⋮</b> en haut à droite.</>,
      <>Dans <b>Caster, enregistrer et partager</b>, sélectionne <b>Installer la page en tant qu’appli</b>.</>,
      <>Clique sur <b>Installer</b> pour confirmer.</>,
    ],
  },
  en: {
    description: "Your outfits and orders, one tap away.",
    install: "Install app",
    pending: "Confirming…",
    title: "Install Milos BG",
    close: "Close guide",
    device: "Choose a device",
    desktopLabel: "Desktop",
    android: [
      <>Open <b>milos-bg.com</b> in Chrome and tap the <b>⋮</b> menu next to the address bar.</>,
      <>Choose <b>Install and create shortcut</b>, then <b>Install page as app</b>.</>,
      <>Tap <b>Install</b> to confirm. Find Milos BG in your apps.</>,
    ],
    ios: [
      <>Open <b>milos-bg.com</b> in Safari and tap <b>Share</b> in the toolbar or menu.</>,
      <>Select <b>Add to Home Screen</b>.</>,
      <>Turn on <b>Open as Web App</b> if shown, then tap <b>Add</b>.</>,
    ],
    desktop: [
      <>Open <b>milos-bg.com</b> in Chrome and click the <b>⋮</b> menu at the top right.</>,
      <>Under <b>Cast, save, and share</b>, select <b>Install page as app</b>.</>,
      <>Click <b>Install</b> to confirm.</>,
    ],
  },
};

function currentDevice(): Device {
  const ua = navigator.userAgent;
  if (/android/i.test(ua)) return "android";
  if (/iPad|iPhone|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) {
    return "ios";
  }
  return "desktop";
}

function Flower() {
  return (
    <svg className="mbgi-flower" aria-hidden="true" viewBox="0 0 40 40" fill="currentColor">
      {[0, 72, 144, 216, 288].map((angle) => (
        <path key={angle} transform={`rotate(${angle} 20 20)`}
          d="M19 18.9C13.7 16 11.8 9.5 13.5 5.6C15.5 .2 23 .1 26.4 4.2C29.1 7.8 26.8 11 23.8 12.9C21.5 14.3 19.7 15.5 19 18.9Z" />
      ))}
    </svg>
  );
}

export default function MilosInstall({ lang = "en", className = "" }: Props) {
  const t = copy[lang];
  const titleId = useId();
  const prompt = useRef<InstallPrompt | null>(null);
  const guide = useRef<HTMLDialogElement>(null);
  const [device, setDevice] = useState<Device>("desktop");
  const [hidden, setHidden] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (hidden) return;
    const mode = window.matchMedia(
      "(display-mode: standalone), (display-mode: minimal-ui), (display-mode: window-controls-overlay)"
    );
    function hide() {
      prompt.current = null;
      guide.current?.close();
      setHidden(true);
    }
    function checkMode() {
      if (mode.matches || (navigator as InstallNavigator).standalone) hide();
    }
    function remember(event: Event) {
      if (typeof (event as InstallPrompt).prompt !== "function") return;
      event.preventDefault();
      prompt.current = event as InstallPrompt;
    }
    checkMode();
    window.addEventListener("beforeinstallprompt", remember);
    window.addEventListener("appinstalled", hide);
    mode.addEventListener?.("change", checkMode);
    return () => {
      window.removeEventListener("beforeinstallprompt", remember);
      window.removeEventListener("appinstalled", hide);
      mode.removeEventListener?.("change", checkMode);
    };
  }, [hidden]);

  function showGuide() {
    setDevice(currentDevice());
    guide.current?.showModal();
  }

  async function install() {
    if (pending) return;
    const event = prompt.current;
    const nav = navigator as InstallNavigator;
    const canInstall = window.isSecureContext && window.top === window.self &&
      document.querySelector('link[rel~="manifest"]') && typeof nav.install === "function";
    if (!event && !canInstall) return showGuide();

    setPending(true);
    try {
      if (event) {
        // Un événement ne sert qu’une fois. Conserver celui que Chrome pourrait émettre ensuite.
        prompt.current = null;
        const result = (await event.prompt()) ?? (await event.userChoice);
        if (result?.outcome === "accepted") setHidden(true);
      } else if (nav.install) {
        await nav.install();
        setHidden(true);
      }
    } catch (error) {
      // Un refus volontaire ne doit pas ouvrir une seconde fenêtre.
      if (!(error instanceof DOMException && error.name === "AbortError")) showGuide();
    } finally {
      setPending(false);
    }
  }

  if (hidden) return null;
  return (
    <div className={`mbgi ${className}`} lang={lang}>
      <style>{styles}</style>
      <div className="mbgi-card" role="group" aria-label="Milos BG">
        <div className="mbgi-brand">
          <span className="mbgi-logo" aria-hidden="true" />
          <div>
            <strong className="mbgi-name">Milos BG <Flower /></strong>
            <p className="mbgi-text">{t.description}</p>
          </div>
        </div>
        <button type="button" className="mbgi-install" onClick={install}
          aria-busy={pending} disabled={pending}>
          <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" />
          </svg>
          <span>{pending ? t.pending : t.install}</span>
        </button>
      </div>
      <dialog className="mbgi-guide" aria-labelledby={titleId} ref={guide}
        onClick={(event) => {
          if (event.target === event.currentTarget) guide.current?.close();
        }}>
        <div className="mbgi-body">
          <div className="mbgi-head">
            <strong id={titleId}>{t.title}</strong>
            <button type="button" className="mbgi-close" aria-label={t.close}
              onClick={() => guide.current?.close()}>
              <svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor"
                strokeWidth="2" aria-hidden="true">
                <path d="M5 5l14 14M19 5 5 19" />
              </svg>
            </button>
          </div>
          <div className="mbgi-devices" role="group" aria-label={t.device}>
            {(["android", "ios", "desktop"] as const).map((item) => (
              <button type="button" key={item} aria-pressed={device === item}
                onClick={() => setDevice(item)}>
                {{ android: "Android", ios: "iPhone / iPad", desktop: t.desktopLabel }[item]}
              </button>
            ))}
          </div>
          <ol className="mbgi-steps" aria-live="polite" aria-atomic="true">
            {t[device].map((step, index) => (
              <li key={index}><span aria-hidden="true">0{index + 1}</span><div>{step}</div></li>
            ))}
          </ol>
        </div>
      </dialog>
    </div>
  );
}

// Icône Milos BG embarquée pour éviter une requête supplémentaire.
const monogram = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAMAAAADACAYAAABS3GwHAAAMYElEQVR42u3da0xb9R/H8c/pYQXqCCJ0ChvbBBWjcTiGGaIQwSkIMVGMF2I0MQGJiQ/QxMTH3jBxuKhRY0LU6dToDMPhLhqzjjDZzc1MmDI2kZvEuTDp6Eov0J8P/K9/ETZKLzs9+35eSR+sl9Pv6fqmPb0dDYACkVAWowcgMhIDINEYAInGAEg0BkCiMQASjQGQaAyARGMAJBoDINEYAInGAEg0BkCiMQASjQGQaAyARGMAJBoDINEYAInGAEg0BkCiMQASjQGQaAyARGMAJBoDINEYAInGAEg0BkCiMQASjQGQaAyARGMAJBoDINEYAInGAEg0BkCiMQASjQGQaAyARGMAJBoDINEYAInGAEg0BkCiMQASjQGQaAyARGMAJBoDINEYAInGAEg0BkCiMQASjQGQaAyARGMAJBoDINEYAInGAEg0BkCiMQASjQGQaAyARGMAJBoDINEYAInGAEg0BkCiMQASjQGQaAyARGMAJBoDINEYAImWYPQAsZKeno7U1FQkJSWFvQxN0+Dz+TAwMAC/3x88PikpCUlJSdA0bcb5PR4PJicnY7I+mqYhJSUFuq7POH56ehputxtTU1PB43Rdx8qVK5GUlASlVNjX6fV64XQ6cfr0aQQCgZisl9EuqQCSk5NRVFSEBx54ALfddhsyMjJgtVpn3VFD5XK58OKLL2JgYAAAkJOTg0cffRQlJSVIT0+HxTLzAXTTpk1obm5GbW0tKisrAQCjo6NoamrCmTNnQr7e4uJi1NfXw2KxwO/3o7m5GSMjI2hpacG1114747w+nw9DQ0P46quv0NbWBpfLBQBYvXo1Xn75ZaSlpYV9e3q9Xvz111/Yv38/Wltb0dnZGVz+pURdCocbbrhBff7558rpdKpoeeedd5TValUAVHFxsTp8+PAFz//6668rAGrDhg3B49xutyovLw95PTRNU++++27w8n6/X915550qNTVVdXd3n/e6PR6P2rhxo7Lb7QqA0nVdvfTSSyoQCETltnC5XKq9vV0VFhYa/n8d5YPhA0R8KCgomPfOuVAnT55UN998swKgMjMz1b59++a9THNzswKg1q9fP+P41157LeR1Wbp0qfrll19mBFRWVqZSU1PVkSNHLnj9gUBANTU1KV3XFQCVm5urfvvtt6jeLr29vaq0tNTw//NoHUy/EZyVlYU33ngDq1evjupyjx8/jhMnTgAAKisrUVhYGPay1q1bB7vdHtJ5i4uLkZOTE9b1aJqG2tparFixAgAwNDSEnp6eqN4ueXl5ePPNN3HNNddEdblGMXUAmqahoaEBxcXFUV/25ORkcMM3Pz9/1sbnQuTl5eGWW26Z93y6rqO6uhpWqzXs67ryyiuRm5sL4P8byNGWn5+PxsZGJCSYfxPS1AEsX74ctbW1szZGo+XcxnNiYmJEy0lOTkZ1dfW8G+PLly9HaWlpRNel63rE84aipqYG119/fcyvJ9ZMHUBRURGuvvpqo8cISVlZGTIzMy94npKSEmRnZxs9akiuuuqqiGONB6YOYNWqVaZ5GM7NzcWtt9563tMXLVqE6upq06yPpmnIz883eoyImTqAJUuWGD1CyKxWK6qrq8+7LZGTkxOTbZlYstvtEW0bxQNTBzA9PW30CAtSWlqKZcuWzXlaKE+R4o3Zbv+5mDqAkZERo0dYkBUrVsz5vDkxMRFVVVWm+2s6Ojpq+ghMHcDBgwdj8jIfgLA/PnEhCQkJqKqqmvU8Py8vD2vXrjXNegCA3+/H3r17Y7Lsi8nUAXR1daGrqysmy7ZYLDG589x+++2z3uhat24dMjIyon5dmqbF7FHlyJEj2LVrV0yWfTGZOoCJiQl8+OGH8Hq9Ro8SsszMTNxxxx3Bf9tsNtxzzz0xey8jFqampvDxxx/jzz//NHqUiJnnVv+PJUuW4LHHHkNNTY3RoyyIruuoqqoKvll14403oqCgwOixFqyiogJ1dXVYunSp0aNExBwvOv+L1WpFTU0NGhsbsWbNGtO8bv5vRUVFuO6669Dd3Y277747oo8sG+HctkxFRQV6enrw1ltv4bPPPovZ9lgsmeoRIDU1Fa+88gpaWlqwdu1aU975gX9ePy8vL8dll12GysrKmG2oxpqu68jPz8fbb7+NDRs2mOp9mXNMcw9avHgxmpqa8OSTT5ru5cL/slgsqKioQG9vL1atWmX0OBFLTExEfX09UlJS8PTTT+P06dNGjxQyUzwCaJqGp556CnV1daa/859TWFiIZ555BikpKUaPEhWapuGhhx7Cc889Z6pHZlMEUFBQgMbGRixatMjoUaImIyMDd911l2mf/sxF13U0NDSgpKTE6FFCFvcBWCwWPPHEE8jKyjJ6lKjSNC3klz7NFElaWhrq6+sj+k7DxRT3ASxbtgwVFRVGj2Eos33coKysbNaX9+NV3Adw0003meYz8uf09vZG7U47MjKC/v5+U71RZrfbsWbNGqPHCEnc36p5eXkX5RtO0fTdd98Ff0olUt988w1GRkZMFYCu66b5tljc36rp6elGj7BgQ0ND+PbbbyNejsvlwpYtWyL6cSujXHHFFUaPEJK4D8CMAoEAtmzZgrNnz0a0nEOHDuHgwYNGr84lLe4DGBsbM3qEsBw4cAA//vhj2JcPBAJoa2vDxMSE0asSFrO8GRb3ARw/fhw+n8/oMRbM6XSira0t7N/UHB0dxY4dO4xejbAEAgH09fUZPUZI4j6Anp4ejI6OGj1GWHbs2IE//vgjrMvu2rULv/76q9GrEJaxsTEcPnzY6DFCEvcBDA8PY/fu3UaPEZa+vj44HI4FX87j8aC1tXXGLz6byd69e/kIEC3nvnzhdDqNHiWs2VtbWxf8hZ2jR49iz549Ro8flsnJSXz00UfweDxGjxKSuA8AAPbs2YMvvvjC6DHC0tnZiZ9//jnk8yul0N7ebtqN/23btmHnzp1GjxEyUwTg8/nw6quv4tChQ0aPsmCnTp3C119/HfJr+WNjY2hvbzd67LAcO3YML7zwQsQv/15MpggAAPr7+9HY2Bj8xeZ4ND4+PufxW7duDfllwc7OThw9enTW8V6vN653TvH777/j2WefRXd3t9GjLIhpAgD+eSpUV1eHn376yehRZjl79iz27ds352k9PT0h/XqF3+8/7zbDhZZvtL6+PjQ0NGD79u1Gj7JgpgoAADo6OvDwww/j008/Des7qLH6WMGXX36J77//fs7TQn1V58SJE+d91Ugphffffx/Hjh2Lyfzh3C4+nw9bt27FI488gm3btsVkrovB8L10hHOw2WzqwQcfVDt37lTj4+Pz7tlkdHRUffDBB6qvry+kPaE4HA6VnJysAKj33nvvvOdzuVxq48aNKisr64LzZmdnz3vdzc3NStO0Cy6nrKxMHThwQE1NTZ13LzH33ntvcDdJra2tIa3v8PCwamlpUYODg/PuVmliYkI5HA71+OOPq5SUFMPvC5EczPPdtf9wu93YvHkztm/fjoKCApSWliI/Px92ux2pqamwWq1wOp0YHBzE/v374XA4MDAwgE8++QSXX375vMsfHx8P/lXs6uqatbfJQCCAkydPYvfu3ejo6Jh375AjIyPYtGkT7r///jlP93g82Lx587x/iR0OB+677z5UVFSgsLAQixcvnnH69PQ0hoeHg/92Op04derUvOvb39+P559/HuvXr0d5eXnwp+fT0tLg9/vhdDoxNjaGnp4edHR04IcffljQjv/ilYb/7SjsUqDrOqxWK5KSkpCQkIDJyUm43e7gxxE0TcPKlSuRnJw877LcbjcGBwej+pQpMTERNpttztOUUjhz5kzUd0eanZ0d0veOvV4vBgYGgt9j0DQNNpsNNpsNU1NT8Hg88Pl8pvtyznwuqQCIFsp0G8FE0cQASDQGQKIxABKNAZBoDIBEYwAkGgMg0RgAicYASDQGQKIxABKNAZBoDIBEYwAkGgMg0RgAicYASDQGQKIxABKNAZBoDIBEYwAkGgMg0RgAicYASDQGQKIxABKNAZBoDIBEYwAkGgMg0RgAicYASDQGQKIxABKNAZBoDIBEYwAkGgMg0RgAicYASDQGQKIxABKNAZBoDIBEYwAkGgMg0RgAicYASDQGQKIxABKNAZBoDIBEYwAkGgMg0RgAicYASDQGQKIxABKNAZBoDIBEYwAkGgMg0RgAicYASDQGQKIxABKNAZBoDIBEYwAkGgMg0RgAicYASDQGQKL9DVSpnMfS25LKAAAAAElFTkSuQmCC";

// Styles isolés par préfixe pour un usage direct, avec ou sans Tailwind.
const styles = `
.mbgi {
  --mbgi-green: #00821a;
  width: 100%;
  max-width: 51rem;
  min-width: 0;
  margin-inline: auto;
  container: mbgi / inline-size;
  color: #000;
  font-family: var(--font-kanit, inherit);
  text-align: left;
  text-transform: none;
  letter-spacing: normal;
  line-height: 1.4;
  overflow-wrap: anywhere;
  color-scheme: light;
}
.mbgi, .mbgi *, .mbgi *::before, .mbgi *::after { box-sizing: border-box }
.mbgi button {
  appearance: none;
  margin: 0;
  font: inherit;
  color: inherit;
  border: 0;
  background: none;
  border-radius: 3px;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}
.mbgi button:focus-visible { outline: 3px solid #000; outline-offset: 3px }
.mbgi-card {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: grid;
  align-items: center;
  gap: 1.125rem;
  padding: 1.125rem;
  border: 1px solid rgba(255,255,255,.92);
  border-radius: 4px;
  background: linear-gradient(110deg, #fffffff0, #ffffffcb 76%, #ffffffed), #ffffff14;
  -webkit-backdrop-filter: blur(20px) saturate(115%);
  backdrop-filter: blur(20px) saturate(115%);
  box-shadow: 0 9px 28px #00000014, 0 2px 6px #0000000d, 0 0 0 1px #00000008, inset 0 1px 0 #fff;
}
.mbgi-brand {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: .95rem;
  min-width: 0;
}
.mbgi-logo {
  width: 3.875rem;
  aspect-ratio: 1;
  background: #000 url("${monogram}") center / 125% no-repeat;
  border-radius: 3px;
  box-shadow: 0 3px 8px #0002;
}
.mbgi-name {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: .5rem;
  font-size: 1.4rem;
  font-weight: 700;
  letter-spacing: .025em;
  line-height: 1.1;
  text-transform: uppercase;
}
.mbgi-flower { color: var(--mbgi-green); width: .84em; height: .84em }
.mbgi .mbgi-text {
  margin: .25rem 0 0;
  padding: 0;
  color: #404040;
  font-size: .925rem;
  font-weight: 400;
  line-height: 1.35;
  text-wrap: balance;
}
.mbgi .mbgi-install {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: .65rem;
  width: 100%;
  min-width: 0;
  min-height: 3.125rem;
  padding: .8rem 1rem;
  background: var(--mbgi-green);
  color: #fff;
  font-size: .92rem;
  font-weight: 600;
  letter-spacing: .075em;
  text-transform: uppercase;
  line-height: 1.25;
  box-shadow: 0 4px 11px #00821a26, inset 0 1px 0 #ffffff36;
  transition: background-color .22s, transform .2s, box-shadow .22s;
}
.mbgi-install svg { flex: none; transition: transform .22s }
.mbgi-install span { min-width: 0 }
.mbgi .mbgi-install:disabled { cursor: progress; background: #404040 }
@container mbgi (min-width: 38rem) {
  .mbgi-card {
    grid-template-columns: minmax(0,1fr) auto;
    gap: 1.5rem;
    padding: 1.5rem 1.75rem;
  }
  .mbgi-brand { gap: 1.2rem }
  .mbgi-logo { width: 4.5rem }
  .mbgi-name { font-size: 1.625rem }
  .mbgi .mbgi-text { font-size: 1rem }
  .mbgi .mbgi-install { min-width: 12.4rem; min-height: 3.375rem; padding-inline: 1.35rem }
}
@container mbgi (max-width: 19.5rem) {
  .mbgi-card { padding: .875rem; gap: .875rem }
  .mbgi-logo { width: 3.25rem }
  .mbgi-brand { gap: .75rem }
  .mbgi-name { font-size: 1.2rem }
  .mbgi .mbgi-text { font-size: .875rem }
}
@container mbgi (max-width: 14rem) {
  .mbgi-brand { grid-template-columns: 1fr; justify-items: center; text-align: center }
  .mbgi-name { justify-content: center }
  .mbgi .mbgi-install { flex-wrap: wrap; padding-inline: .5rem }
}
.mbgi-guide {
  position: fixed;
  inset: 0;
  margin: auto;
  width: min(28rem, calc(100vw - 2rem));
  height: fit-content;
  max-width: none;
  max-height: 88vh;
  max-height: 88dvh;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 0;
  border: 0;
  border-radius: 4px;
  color: #000;
  background: #fff;
  box-shadow: 0 14px 52px #0003;
}
.mbgi-guide::backdrop { background: #0008; -webkit-backdrop-filter: blur(4px); backdrop-filter: blur(4px) }
.mbgi-body { padding: 1.125rem clamp(1rem, 5vw, 1.5rem) 1.5rem }
.mbgi-head { display: flex; align-items: center; justify-content: space-between; gap: .6rem }
.mbgi-head strong { text-transform: uppercase; font-weight: 700; font-size: 1.3rem; line-height: 1.2 }
.mbgi .mbgi-close {
  flex: none;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  margin-right: -.55rem;
}
.mbgi-devices { display: flex; flex-wrap: wrap; margin: .875rem 0 1.25rem; background: #0000000d }
.mbgi-devices button {
  flex: 1 1 auto;
  min-width: 0;
  padding: .5rem .3rem;
  min-height: 44px;
  font-size: .875rem;
  font-weight: 500;
}
.mbgi-devices button[aria-pressed=true] { color: #fff; background: #000 }
.mbgi .mbgi-steps {
  display: grid;
  gap: 1rem;
  list-style: none;
  margin: 0;
  padding: 0;
  font-size: 1rem;
  line-height: 1.48;
  color: #404040;
  font-weight: 400;
}
.mbgi-steps li { display: flex; gap: .875rem; align-items: baseline }
.mbgi-steps b { color: #000; font-weight: 600 }
.mbgi-steps span { color: var(--mbgi-green); font-weight: 600; flex: none; font-variant-numeric: tabular-nums }
@media (hover: hover) {
  .mbgi .mbgi-install:enabled:hover { background: #000; box-shadow: 0 5px 15px #0002 }
  .mbgi-install:enabled:hover svg { transform: translateY(2px) }
  .mbgi .mbgi-close:hover, .mbgi-devices button[aria-pressed=false]:hover { background: #0001 }
}
.mbgi .mbgi-install:enabled:active { transform: scale(.98) }
@media (prefers-reduced-motion: no-preference) {
  .mbgi-card::after {
    content: "";
    position: absolute;
    z-index: 1;
    inset: -15% 0;
    pointer-events: none;
    background: linear-gradient(110deg, transparent 28%, #4040400b 40%, #ffffff17 43%,
      #ffffff35 49%, #ffffff0f 54%, #40404009 57%, #ffffff21 61%, transparent 69%);
    transform: translateX(-100%);
    animation: mbgi-shine 7s ease-in-out .35s infinite;
  }
  @keyframes mbgi-shine {
    0% { transform: translateX(-100%) }
    30%, 100% { transform: translateX(100%) }
  }
}
@media (prefers-reduced-motion: reduce) {
  .mbgi .mbgi-install, .mbgi .mbgi-install svg { transition: none; transform: none !important }
}
@media (display-mode: standalone), (display-mode: minimal-ui), (display-mode: window-controls-overlay) {
  .mbgi { display: none }
}
@media (forced-colors: active) {
  .mbgi-card, .mbgi button { border: 1px solid ButtonText }
  .mbgi-card::after { display: none }
  .mbgi-devices button[aria-pressed=true] { border: 3px solid Highlight }
}
`;
