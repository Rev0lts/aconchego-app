/**
 * Motor da rotina do dia: a partir da hora em que o bebê acordou, das janelas de sono da idade
 * e da hora de dormir planejada, monta o dia (sonecas, ritual e berço) e se refaz sozinho
 * a cada sono registrado.
 */
import { janelaPara, type Evento } from "./sono";

export type EstadoBloco = "feito" | "agora" | "proximo" | "passou";
export type Bloco = {
  id: string;
  tipo: "acordar" | "soneca" | "ritual" | "berco";
  titulo: string;
  ini: number;
  fim?: number;
  estado: EstadoBloco;
  real: boolean; // já aconteceu de verdade (registrado)
  emCurso?: boolean;
};

/** Quantas sonecas por dia, pela idade em meses (referências gerais de sono infantil). */
export function sonecasPorIdade(m: number) {
  if (m < 4) return 4;
  if (m < 8) return 3;
  if (m < 15) return 2;
  return 1;
}

/** Duração típica de cada soneca, em minutos. A última do dia é mais curta quando há 3 ou mais. */
export function duracoes(n: number) {
  if (n >= 4) return [60, 60, 45, 30];
  if (n === 3) return [75, 75, 40];
  if (n === 2) return [75, 90];
  return [120];
}

/** Janelas acordado do dia: a primeira é a mais curta e a última (antes da noite) a mais longa. */
export function janelasDoDia(m: number, n: number) {
  const j = janelaPara(m);
  return Array.from({ length: n + 1 }, (_, k) => Math.round(j.de + ((j.a - j.de) * k) / n));
}

const MIN = 6e4;
const arred5 = (t: number) => Math.round(t / (5 * MIN)) * 5 * MIN;

export function montarDia(opts: {
  agora: number;
  meses: number;
  ev: Evento[];
  acordarPlanejado: string; // "07:00"
  dormirPlanejado: string; // "20:00"
  ritualMin: number;
}) {
  const { agora, meses, acordarPlanejado, dormirPlanejado, ritualMin } = opts;
  const ev = [...opts.ev].sort((a, b) => a.t - b.t);
  const dia = new Date(agora); dia.setHours(0, 0, 0, 0);
  const d0 = dia.getTime();
  const hm = (s: string) => { const [h, m] = s.split(":").map(Number); return d0 + (h * 60 + m) * MIN; };
  const n = sonecasPorIdade(meses);
  const dur = duracoes(n);
  const win = janelasDoDia(meses, n);
  const alvoBerco = hm(dormirPlanejado);

  // Despertar da manhã: o primeiro "acorda" entre 4h e 11h de hoje
  const despertar = ev.find((e) => e.e === "acorda" && e.t >= d0 + 4 * 60 * MIN && e.t <= d0 + 11 * 60 * MIN);
  const acordou = despertar?.t ?? null;
  const base = acordou ?? hm(acordarPlanejado);

  // Sonecas reais depois do despertar e antes das 19h
  const depois = ev.filter((e) => e.t > base && e.t < d0 + 19 * 60 * MIN);
  const reais: { ini: number; fim?: number }[] = [];
  for (const e of depois) {
    if (e.e === "dorme") reais.push({ ini: e.t });
    else if (reais.length && reais[reais.length - 1].fim === undefined) reais[reais.length - 1].fim = e.t;
  }

  const blocos: Bloco[] = [];
  blocos.push({
    id: "acordar", tipo: "acordar", titulo: acordou ? "Acordou" : "Acordar", ini: base, real: !!acordou,
    estado: acordou ? "feito" : agora < base ? "proximo" : "agora",
  });

  let t = base;
  for (let k = 0; k < n; k++) {
    const r = reais[k];
    if (r) {
      const emCurso = r.fim === undefined;
      blocos.push({ id: `s${k}`, tipo: "soneca", titulo: `Soneca ${k + 1}`, ini: r.ini, fim: r.fim ?? r.ini + dur[k] * MIN, real: true, emCurso, estado: emCurso ? "agora" : "feito" });
      t = r.fim ?? Math.max(agora, r.ini + dur[k] * MIN);
    } else {
      const ini = arred5(t + win[k] * MIN), fim = ini + dur[k] * MIN;
      const estado: EstadoBloco = agora > fim ? "passou" : agora >= ini - 15 * MIN ? "agora" : "proximo";
      blocos.push({ id: `s${k}`, tipo: "soneca", titulo: `Soneca ${k + 1}`, ini, fim, real: false, estado });
      t = estado === "passou" ? Math.max(t, Math.min(agora, fim)) : fim;
    }
  }

  // Hora de dormir: o plano manda, mas o dia real pode pedir ajuste
  const naturalBerco = t + win[n] * MIN;
  let berco = alvoBerco;
  let nota: string | null = null;
  const ultima = blocos.filter((b) => b.tipo === "soneca").at(-1)!;
  const novinho = meses < 4;
  if (novinho) {
    // antes dos 4 meses não forçamos horário: a noite segue a janela natural
    berco = arred5(Math.min(Math.max(naturalBerco, alvoBerco - 60 * MIN), alvoBerco + 90 * MIN));
  } else if (naturalBerco > alvoBerco + 20 * MIN && !ultima.real) {
    const limite = arred5(alvoBerco - win[n] * MIN);
    if (ultima.ini < limite - 20 * MIN) {
      ultima.fim = Math.min(ultima.fim!, limite);
      nota = `Acorde da última soneca até ${hhmmL(limite)} para manter a hora de dormir.`;
    } else {
      ultima.ini = limite - 30 * MIN; ultima.fim = limite; ultima.titulo = "Soneca curta";
      ultima.estado = agora > ultima.fim ? "passou" : agora >= ultima.ini - 15 * MIN ? "agora" : "proximo";
      nota = `As sonecas atrasaram. Uma soneca curta de 30 minutos, até ${hhmmL(limite)}, segura até a hora de dormir.`;
    }
  } else if (naturalBerco > alvoBerco + 20 * MIN && ultima.real) {
    nota = "A última soneca terminou tarde. Mantenha a hora de dormir: um dia mais curto não atrapalha.";
  } else if (naturalBerco < alvoBerco - 30 * MIN && !ultima.real) {
    // enquanto a hora de dormir é antecipada aos poucos, a última soneca planejada vai mais para o fim da tarde
    // o tempo que sobra é dividido entre as janelas das sonecas ainda planejadas
    const desloc = alvoBerco - win[n] * MIN - (ultima.fim ?? ultima.ini);
    const plan = blocos.filter((b) => b.tipo === "soneca" && !b.real && b.estado !== "passou");
    plan.forEach((b, j) => {
      const sh = (desloc * (j + 1)) / plan.length;
      b.ini = arred5(b.ini + sh); b.fim = arred5((b.fim ?? b.ini) + sh);
      b.estado = agora > b.fim ? "passou" : agora >= b.ini - 15 * MIN ? "agora" : "proximo";
    });
  } else if (naturalBerco < alvoBerco - 30 * MIN) {
    berco = arred5(Math.max(naturalBerco, alvoBerco - 60 * MIN));
    nota = `Dia de sonecas curtas: hoje vale dormir mais cedo, às ${hhmmL(berco)}. Cedo demais não existe quando o bebê está cansado.`;
  }

  const ritual = berco - ritualMin * MIN;
  const noite = ev.length && ev[ev.length - 1].e === "dorme" && ev[ev.length - 1].t >= ritual - 60 * MIN;
  blocos.push({ id: "ritual", tipo: "ritual", titulo: "Ritual da noite", ini: ritual, fim: berco, real: false, estado: noite ? "feito" : agora >= ritual - 10 * MIN && agora < berco + 30 * MIN ? "agora" : agora > berco + 30 * MIN ? "passou" : "proximo" });
  blocos.push({ id: "berco", tipo: "berco", titulo: "No berço", ini: berco, real: !!noite, estado: noite ? "feito" : agora >= berco - 5 * MIN ? "agora" : "proximo" });

  // Só um bloco "agora": o primeiro que estiver nesse estado
  let achou = false;
  for (const b of blocos) { if (b.estado === "agora") { if (achou) b.estado = "proximo"; achou = true; } }
  return { blocos, berco, nota, n, win, dur };
}

function hhmmL(t: number) { const d = new Date(t); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; }

/** Hora em que o bebê pegou no sono em cada noite (17h às 2h), dos últimos `dias`. */
export function noites(ev: Evento[], dias: number, agora = Date.now()) {
  const ord = [...ev].sort((a, b) => a.t - b.t);
  const out: { dia: number; t: number | null }[] = [];
  for (let k = dias - 1; k >= 0; k--) {
    const d = new Date(agora); d.setHours(17, 0, 0, 0); d.setDate(d.getDate() - k);
    const ini = d.getTime(), fim = ini + 9 * 60 * MIN;
    const candidatos = ord.filter((x) => x.e === "dorme" && x.t >= ini && x.t <= fim);
    let t: number | null = null;
    for (const c of candidatos) {
      const prox = ord.find((x) => x.t > c.t && x.e === "acorda");
      if (!prox || prox.t - c.t > 2 * 60 * MIN) { t = c.t; break; }
    }
    if (t === null && candidatos.length) t = candidatos[0].t;
    out.push({ dia: ini, t });
  }
  return out;
}
