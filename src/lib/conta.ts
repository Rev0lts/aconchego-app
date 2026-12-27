import { del, entries, set } from "idb-keyval";

/** Chaves que pertencem à sessão, não aos dados da mãe. */
const SESSAO = new Set(["ac_token", "ac_cache", "ac_dono", "ac_mae", "ac_recarregou"]);
const ARQ = "acarq:";

/**
 * Cada e-mail tem os seus dados no aparelho. Quando entra um e-mail diferente
 * do último, os dados do anterior são guardados à parte (não apagados) e os do
 * novo e-mail voltam, se ele já usou este celular antes.
 */
export async function trocarDono(email: string) {
  const dono = localStorage.getItem("ac_dono");
  if (dono === email) return;
  // Aparelho de antes desta versão: os dados ficam com quem entrar agora.
  if (dono === null) { localStorage.setItem("ac_dono", email); return; }

  // 1. Guarda os dados de quem saiu
  const dados: Record<string, string> = {};
  for (const k of Object.keys(localStorage)) {
    if (k.startsWith("ac_") && !SESSAO.has(k)) { dados[k] = localStorage.getItem(k)!; localStorage.removeItem(k); }
  }
  if (Object.keys(dados).length) localStorage.setItem(ARQ + dono, JSON.stringify(dados));
  try {
    for (const [k, v] of await entries()) {
      if (typeof k === "string" && k.startsWith("foto:")) { await set(`arq:${dono}:${k}`, v); await del(k); }
    }
  } catch { /* sem fotos */ }

  // 2. Devolve os dados de quem entrou, se houver
  const guardado = localStorage.getItem(ARQ + email);
  if (guardado) {
    try { for (const [k, v] of Object.entries(JSON.parse(guardado) as Record<string, string>)) localStorage.setItem(k, v); } catch { /* ignora */ }
    localStorage.removeItem(ARQ + email);
  }
  try {
    const pre = `arq:${email}:`;
    for (const [k, v] of await entries()) {
      if (typeof k === "string" && k.startsWith(pre)) { await set(k.slice(pre.length), v); await del(k); }
    }
  } catch { /* sem fotos */ }

  localStorage.setItem("ac_dono", email);
  // Avisa as telas abertas para relerem os dados do novo dono
  for (const k of new Set([...Object.keys(dados), ...Object.keys(localStorage)])) {
    if (k.startsWith("ac_")) window.dispatchEvent(new CustomEvent("ac-store", { detail: k }));
  }
}
