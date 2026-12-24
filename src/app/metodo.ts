import { ls, hojeISO, hhmm } from "../lib/store";

/* ---------- Tipos guardados no aparelho ---------- */
export type Assoc = "peito" | "colo" | "movimento" | "nenhuma";
export type Diag = { assoc: Assoc; principal: number; lat: number; desp: number; data: string };
export type Checkin = { lat: number; desp: number; mae: number; mamadas?: number };
export type Horarios = { acordar: string; dormeReal: string; alvo: string; inicio: string; inicioT?: number; ajuste?: string };

export const LAT = ["Até 15 min", "15 a 30 min", "30 a 60 min", "Mais de 1h"];
export const DESP = ["Nenhuma", "1 vez", "2 vezes", "3 vezes", "4 ou mais"];
export const MAE = ["😩", "😐", "🙂", "😊"];
export const PRINCIPAL = ["Acorda muito à noite", "Demora para pegar no sono", "Sonecas curtas", "Acorda cedo demais"];

export const checkins = () => ls.get<Record<string, Checkin>>("ac_checkins", {});
export const checkinsOrdenados = () => Object.entries(checkins()).sort(([a], [b]) => a.localeCompare(b));

/** Minutos a partir de "HH:MM". */
export const min = (s: string) => {
  const [h, m] = s.split(":").map(Number);
  return h * 60 + m;
};
export const hm = (m: number) => {
  m = ((Math.round(m) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

/** Ajuste gradual da hora de dormir: antecipa 15 min a cada 2 noites boas (dormiu em até 15 min). */
export function horaDeDormirHoje(h: Horarios | null) {
  if (!h) return null;
  // depois de um "salto" (o bebê dormiu cedo sozinho), as noites boas contam a partir do novo horário
  const desde = h.ajuste && h.ajuste > h.inicio ? h.ajuste : h.inicio;
  const boas = checkinsOrdenados().filter(([d, c]) => d > desde && c.lat === 0).length;
  const passos = Math.floor(boas / 2);
  const real = min(h.dormeReal), alvo = min(h.alvo);
  const diff = ((real - alvo) % 1440 + 1440) % 1440; // quanto falta antecipar
  const anteciparMax = diff > 720 ? 0 : diff;
  const antecipado = Math.min(anteciparMax, passos * 15);
  const ajustada = bercoHojeAjustado();
  return { hora: ajustada ?? hm(real - antecipado), faltam: Math.ceil((anteciparMax - antecipado) / 15), boas, chegou: antecipado >= anteciparMax };
}

/** Sugere subir de degrau quando as 2 últimas noites foram boas. */
export function prontaParaSubir() {
  const ult = checkinsOrdenados().slice(-2);
  const desde = ls.get<string>("ac_degrau_desde", "");
  return ult.length === 2 && ult.every(([d, c]) => d > desde && c.lat === 0);
}

/** Hoje à noite, a mãe pode ter adiantado a hora de dormir (bebê cansado demais). */
export const bercoHojeAjustado = () => { const x = ls.get<{ data: string; hora: string } | null>("ac_berco_hoje", null); return x && x.data === hojeISO() ? x.hora : null; };

export const hojeTemCheckin = () => !!checkins()[hojeISO()];

/** Abre o modo madrugada de qualquer tela. */
/** Abre o modo madrugada. Com registrar, a mãe disse que o bebê acordou: o despertar entra no diário na hora. */
export const abrirMadrugada = (opts?: { registrar?: boolean } | unknown) =>
  window.dispatchEvent(new CustomEvent("ac-madrugada", { detail: { registrar: !!(opts && typeof opts === "object" && (opts as { registrar?: boolean }).registrar === true) } }));

/* ---------- Biblioteca do ritual ---------- */
export const PASSOS_RITUAL: Record<string, { nome: string; min: number; emoji: string; dica: string }> = {
  banho: { nome: "Banho morno", min: 10, emoji: "🛁", dica: "Água morna, luz mais baixa, voz calma." },
  massagem: { nome: "Massagem", min: 5, emoji: "🤲", dica: "Movimentos lentos nas pernas, barriga e costas." },
  pijama: { nome: "Fralda e pijama", min: 4, emoji: "🧷", dica: "Já no quarto, com a luz baixinha." },
  mamada: { nome: "Mamada com luz baixa", min: 10, emoji: "🍼", dica: "Sem telas. Termine antes de ele adormecer." },
  dentes: { nome: "Limpar gengiva ou dentes", min: 2, emoji: "🪥", dica: "Gaze ou escovinha, sem pressa." },
  livro: { nome: "Livro", min: 5, emoji: "📖", dica: "O mesmo livro todas as noites é ótimo." },
  cancao: { nome: "Canção", min: 3, emoji: "🎵", dica: "Sempre a mesma, bem baixinho." },
  abraco: { nome: "Abraço e frase de boa noite", min: 2, emoji: "💗", dica: "A mesma frase todo dia: “Hora de dormir, mamãe te ama.”" },
  berco: { nome: "Berço", min: 1, emoji: "🛏️", dica: "Sonolento, mas de olhos abertos, se ele já estiver nesse degrau." },
};
export const RITUAL_PADRAO = ["banho", "pijama", "mamada", "livro", "cancao", "abraco", "berco"];

/* ---------- Auditoria do quarto ---------- */
export const QUARTO = [
  { id: "escuro", t: "Quarto bem escuro nas sonecas e à noite", grupo: "Ambiente" },
  { id: "ruido", t: "Ruído branco contínuo durante todo o sono", grupo: "Ambiente" },
  { id: "temp", t: "Temperatura entre 20 e 22 °C", grupo: "Ambiente" },
  { id: "luzes", t: "Sem luzinhas de aparelhos ou frestas", grupo: "Ambiente" },
  { id: "manha", t: "Cortina aberta logo ao acordar", grupo: "Rotina" },
  { id: "telas", t: "Sem telas na hora antes de dormir", grupo: "Rotina" },
  { id: "costas", t: "Sempre de barriga para cima", grupo: "Segurança" },
  { id: "colchao", t: "Colchão firme, lençol bem preso", grupo: "Segurança" },
  { id: "vazio", t: "Nada solto no berço (travesseiro, protetor, bichinhos)", grupo: "Segurança" },
  { id: "roupa", t: "Roupa com uma camada a mais que a sua, sem excesso", grupo: "Segurança" },
];

/* ---------- Sinais de sono ---------- */
export const SINAIS = {
  precoces: ["Olhar parado ou distante", "Menos interesse em brincar", "Fica mais quietinho", "Primeiro bocejo", "Movimentos mais lentos", "Vira o rosto do estímulo"],
  tardios: ["Esfrega os olhos", "Puxa a orelha", "Fica irritado", "Choro", "Arqueia as costas", "Fica “elétrico”"],
};

export const agoraHHMM = () => hhmm(Date.now());
