import { entries, set } from "idb-keyval";
import { hojeISO, ls } from "./store";

/** Chaves que não entram no backup (sessão e cache do servidor). */
const FORA = new Set(["ac_token", "ac_cache", "ac_recarregou", "ac_dono"]);

const paraBase64 = (b: Blob) => new Promise<string>((ok, erro) => {
  const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = erro; r.readAsDataURL(b);
});

/** Gera um arquivo com tudo que está no aparelho: registros, agenda, notas e fotos. */
export async function gerarBackup() {
  const dados: Record<string, unknown> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)!;
    if (!k.startsWith("ac_") || FORA.has(k)) continue;
    try { dados[k] = JSON.parse(localStorage.getItem(k)!); } catch { /* ignora */ }
  }
  const fotos: Record<string, string> = {};
  for (const [k, v] of await entries()) {
    if (typeof k === "string" && k.startsWith("foto:") && v instanceof Blob) fotos[k] = await paraBase64(v);
  }
  const json = JSON.stringify({ app: "aconchego", versao: 1, criado: new Date().toISOString(), dados, fotos });
  return new File([json], `aconchego-backup-${hojeISO()}.json`, { type: "application/json" });
}

/** Compartilha o backup (Drive, WhatsApp, e-mail) ou baixa o arquivo. */
export async function salvarBackup() {
  const f = await gerarBackup();
  ls.set("ac_ultimo_backup", Date.now());
  if (navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f], title: "Backup do Aconchego" }); return "compartilhado"; }
    catch (e) { if ((e as Error).name === "AbortError") return "cancelado"; }
  }
  const url = URL.createObjectURL(f);
  const a = document.createElement("a"); a.href = url; a.download = f.name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return "baixado";
}

/** Restaura um backup: devolve quantos itens e fotos voltaram. */
export async function restaurarBackup(arq: File) {
  const j = JSON.parse(await arq.text());
  if (j?.app !== "aconchego" || typeof j.dados !== "object") throw new Error("Este arquivo não é um backup do Aconchego.");
  let n = 0, f = 0;
  for (const [k, v] of Object.entries(j.dados as Record<string, unknown>)) {
    if (!k.startsWith("ac_") || FORA.has(k)) continue;
    localStorage.setItem(k, JSON.stringify(v)); n++;
  }
  for (const [k, uri] of Object.entries((j.fotos ?? {}) as Record<string, string>)) {
    if (!k.startsWith("foto:")) continue;
    const b = await (await fetch(uri)).blob();
    await set(k, b); f++;
  }
  return { n, f };
}

/** O app está instalado na tela inicial? (no iPhone, só assim os dados ficam protegidos). */
export const instalado = () =>
  window.matchMedia?.("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
export const ehIphone = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
