/**
 * Emojis 3D (Fluent Emoji, Microsoft, licença MIT) no lugar dos emojis do sistema,
 * para o app ficar igual e bonito em qualquer celular.
 */
import { Fragment, type ReactNode } from "react";
import mapa from "./emoji-mapa.json";

const M = mapa as Record<string, string>;
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const padrao = Object.keys(M)
  .sort((a, b) => b.length - a.length)
  .map((k) => [...k].map((c) => esc(c) + "\\uFE0F?").join(""))
  .join("|");
const RX = new RegExp(`(${padrao})`, "u");
const RX_G = new RegExp(`(${padrao})`, "gu");

export function urlEmoji(e: string) {
  const cp = M[e.replace(/\uFE0F/g, "")];
  return cp ? `/emoji/${cp}.webp` : null;
}

export function Emoji({ e, className = "" }: { e: string; className?: string }) {
  const u = urlEmoji(e);
  if (!u) return <>{e}</>;
  return (
    <img src={u} alt={e} draggable={false} loading="lazy" decoding="async"
      className={`inline-block h-[1.2em] w-[1.2em] select-none align-[-0.24em] ${className}`} />
  );
}

/** Troca os emojis de um texto por imagens; qualquer outra coisa passa direto. */
export function comEmoji<T>(x: T): T | ReactNode {
  if (typeof x !== "string" || !RX.test(x)) return x;
  return x.split(RX_G).map((p, i) => (i % 2 ? <Emoji key={i} e={p} /> : p ? <Fragment key={i}>{p}</Fragment> : null));
}
