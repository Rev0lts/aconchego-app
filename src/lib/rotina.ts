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
  estimado?: boolean; // despertar não registrado, considerado no horário de sempre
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

export type Situacao = { tipo: "dia" } | { tipo: "noite"; desde?: number } | { tipo: "madrugada"; desde: number };

export function montarDia(opts: {
  agora: number;
  meses: number;
  ev: Evento[];
  acordarPlanejado: string; // "07:00"
  dormirPlanejado: string; // "20:00"
  ritualMin: number;
  inicioT?: number; // quando a mãe começou o plano (o primeiro dia esconde o que veio antes)
  fixo?: boolean; // a mãe escolheu a hora de dormir de hoje: o app não mexe nela
}) {
  const { agora, meses, acordarPlanejado, dormirPlanejado, ritualMin, inicioT, fixo } = opts;
  const ev = [...opts.ev].sort((a, b) => a.t - b.t);
  const dia = new Date(agora); dia.setHours(0, 0, 0, 0);
  const d0 = dia.getTime();
  const hm = (s: string) => { const [h, m] = s.split(":").map(Number); return d0 + (h * 60 + m) * MIN; };
  const n = sonecasPorIdade(meses);
  const dur = duracoes(n);
  const win = janelasDoDia(meses, n);
  const novinho = meses < 4;
  // Nas primeiras semanas (menos de 2 meses) a noite começa mais tarde: no sono mais longo, entre 20h e 23h
  const recem = meses < 2;
  const alvoBerco = hm(dormirPlanejado);
  const est = (ini: number, fim: number): EstadoBloco => (agora > fim ? "passou" : agora >= ini - 15 * MIN ? "agora" : "proximo");

  // Despertar da manhã: o primeiro "acorda" entre 4h e 11h depois do qual o bebê ficou acordado de verdade.
  // Acordar às 5h e voltar a dormir em 20 minutos é despertar da madrugada, não início do dia.
  const limiar = Math.max(30, Math.min(60, janelaPara(meses).de * 0.8)) * MIN;
  const despertar = ev.find((e) => {
    if (e.e !== "acorda" || e.t < d0 + 4 * 60 * MIN || e.t > d0 + 11 * 60 * MIN) return false;
    const volta = ev.find((x) => x.t > e.t && x.e === "dorme");
    return !volta || volta.t - e.t >= limiar;
  });
  const acordou = despertar?.t ?? null;
  const base = acordou ?? hm(acordarPlanejado);
  // ninguém registrou o despertar, mas a hora já passou: consideramos que ele acordou no horário de sempre
  const estimado = !acordou && agora >= base;

  // Sonecas reais depois do despertar e antes das 19h
  const depois = ev.filter((e) => e.t > base && e.t < d0 + 19 * 60 * MIN);
  const reais: { ini: number; fim?: number }[] = [];
  for (const e of depois) {
    if (e.e === "dorme") reais.push({ ini: e.t });
    else if (reais.length && reais[reais.length - 1].fim === undefined) reais[reais.length - 1].fim = e.t;
  }

  const blocos: Bloco[] = [];
  blocos.push({
    id: "acordar", tipo: "acordar", titulo: acordou || estimado ? "Acordou" : "Acordar", ini: base, real: !!acordou, estimado,
    estado: acordou || estimado ? "feito" : agora >= base - 30 * MIN ? "agora" : "proximo",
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
      const estado = est(ini, fim);
      blocos.push({ id: `s${k}`, tipo: "soneca", titulo: `Soneca ${k + 1}`, ini, fim, real: false, estado });
      t = estado === "passou" ? Math.max(t, Math.min(agora, fim)) : fim;
    }
  }

  // Antes dos 4 meses: soneca planejada que começaria depois das 19h15 vira parte da noite
  if (novinho) {
    for (let i = blocos.length - 1; i >= 1; i--) {
      const b = blocos[i];
      if (b.tipo === "soneca" && !b.real && b.ini > d0 + (recem ? 20.5 : 19.25) * 60 * MIN) blocos.splice(i, 1);
    }
    const ultB = blocos.at(-1)!;
    if (ultB.tipo === "soneca") t = ultB.real ? (ultB.emCurso ? Math.max(agora, ultB.fim!) : ultB.fim!) : ultB.estado === "passou" ? Math.max(t, Math.min(agora, ultB.fim!)) : ultB.fim!;
    else t = Math.max(base, t);
    // O dia de um bebê pequeno não tem um buraco de horas até a noite: as sonecas continuam
    // no mesmo ritmo até perto do começo da noite.
    const inicioNoite = d0 + (recem ? 20 : 19) * 60 * MIN;
    let k = blocos.filter((b) => b.tipo === "soneca").length;
    while (t + win[n] * MIN < inicioNoite - 15 * MIN && k < 9) {
      const ini = arred5(t + win[n] * MIN), fim = ini + 45 * MIN;
      if (fim + win[n] * MIN > inicioNoite + 60 * MIN) break;
      const estado = est(ini, fim);
      blocos.push({ id: `s${k}`, tipo: "soneca", titulo: `Soneca ${k + 1}`, ini, fim, real: false, estado });
      t = estado === "passou" ? Math.max(t, Math.min(agora, fim)) : fim;
      k++;
    }
  }
  // Hora de dormir: o plano manda, mas o dia real pode pedir ajuste
  const naturalBerco = t + win[n] * MIN;
  let berco = alvoBerco;
  let nota: string | null = null;
  const ultima = (blocos.filter((b) => b.tipo === "soneca").at(-1) ?? blocos[0])!;
  if (novinho) {
    // antes dos 4 meses não forçamos horário: a noite segue a janela natural, entre 19h e 22h30
    berco = recem
      ? arred5(Math.min(Math.max(naturalBerco, d0 + 20 * 60 * MIN), d0 + 23 * 60 * MIN))
      : arred5(Math.min(Math.max(naturalBerco, d0 + 19 * 60 * MIN), d0 + 22 * 60 * MIN));
  } else if (naturalBerco > alvoBerco + 20 * MIN && !ultima.real) {
    // As sonecas atrasaram. Encurta ou troca a última soneca planejada por uma curta, sem nunca
    // sobrepor a soneca anterior: se não couber, ela sai e a anterior é que se ajusta.
    const limite = arred5(alvoBerco - win[n] * MIN);
    const folgaMin = janelaPara(meses).de * 0.8 * MIN;
    for (;;) {
      const sonecas = blocos.filter((b) => b.tipo === "soneca");
      const u = sonecas.at(-1);
      if (!u) break;
      if (u.real) {
        const fimU = u.emCurso ? Math.max(agora, u.fim ?? u.ini) : u.fim ?? u.ini;
        if (limite - 30 * MIN - fimU >= folgaMin * 0.85) {
          const ini = limite - 30 * MIN;
          blocos.push({ id: "ponte", tipo: "soneca", titulo: "Soneca curta", ini, fim: limite, real: false, estado: est(ini, limite) });
          nota = `Uma soneca curta de 30 minutos, até ${hhmmL(limite)}, segura até a hora de dormir.`;
        } else if (fimU + win[n] * MIN < alvoBerco - 30 * MIN) {
          berco = arred5(Math.max(fimU + win[n] * MIN, alvoBerco - 90 * MIN));
          nota = `Hoje vale dormir um pouco mais cedo, às ${hhmmL(berco)}. Cedo demais não existe quando o bebê está cansado.`;
        } else nota = "A soneca foi tarde hoje. Mantenha a hora de dormir: um dia mais curto não atrapalha.";
        break;
      }
      const anterior = sonecas.at(-2) ?? blocos[0];
      const fimAnterior = anterior.real && anterior.emCurso ? Math.max(agora, anterior.fim ?? anterior.ini) : anterior.fim ?? anterior.ini;
      if (u.ini < limite - 20 * MIN) {
        u.fim = Math.min(u.fim!, limite); u.estado = est(u.ini, u.fim);
        nota = `Acorde da última soneca até ${hhmmL(limite)} para manter a hora de dormir.`;
        break;
      }
      const ini = limite - 30 * MIN;
      if (ini - fimAnterior >= folgaMin) {
        u.ini = ini; u.fim = limite; u.titulo = "Soneca curta"; u.estado = est(u.ini, u.fim);
        nota = inicioT && inicioT >= d0
          ? `Hoje começamos daqui: uma soneca curta de 30 minutos, até ${hhmmL(limite)}, ajuda a chegar bem na hora de dormir.`
          : `As sonecas atrasaram. Uma soneca curta de 30 minutos, até ${hhmmL(limite)}, segura até a hora de dormir.`;
        break;
      }
      blocos.splice(blocos.indexOf(u), 1);
      if (anterior.tipo !== "soneca") break;
    }
  } else if (naturalBerco > alvoBerco + 20 * MIN && ultima.real) {
    nota = "A soneca foi tarde hoje. Mantenha a hora de dormir: um dia mais curto não atrapalha.";
  } else if (naturalBerco < alvoBerco - 30 * MIN && !ultima.real) {
    // Enquanto a hora de dormir ainda está tarde, o dia fica mais longo. As janelas acordado podem crescer
    // só até o máximo da idade; o que sobrar vira uma soneca curtinha no fim da tarde, para o bebê não chegar exausto na noite.
    const maxW = janelaPara(meses).a;
    let falta = alvoBerco - win[n] * MIN - (ultima.fim ?? ultima.ini);
    const plan = blocos.filter((b) => b.tipo === "soneca" && !b.real && b.estado !== "passou");
    const folgas = plan.map((b) => Math.max(0, maxW - win[+b.id.slice(1)]) * MIN);
    const cabe = Math.min(falta, folgas.reduce((a, x) => a + x, 0));
    let acum = 0;
    plan.forEach((b, j) => {
      acum += folgas[j] && cabe ? (cabe * folgas[j]) / folgas.reduce((a, x) => a + x, 0) : 0;
      b.ini = arred5(b.ini + acum); b.fim = arred5((b.fim ?? b.ini) + acum);
      b.estado = est(b.ini, b.fim);
    });
    falta -= cabe;
    const fimUlt = (plan.at(-1) ?? ultima).fim ?? ultima.ini;
    if (falta > 40 * MIN) {
      const ini = arred5(alvoBerco - win[n] * MIN - 30 * MIN), fim = ini + 30 * MIN;
      if (ini - fimUlt >= janelaPara(meses).de * MIN * 0.8) {
        blocos.push({ id: "ponte", tipo: "soneca", titulo: "Soneca curtinha", ini, fim, real: false, estado: est(ini, fim) });
        nota = "Enquanto a hora de dormir ainda está tarde, uma soneca curtinha no fim da tarde evita que o bebê chegue exausto na noite. Ela some sozinha conforme a noite for adiantando.";
      }
    }
  } else if (naturalBerco < alvoBerco - 30 * MIN) {
    berco = arred5(Math.max(naturalBerco, alvoBerco - 60 * MIN));
    nota = `Dia de sonecas curtas: hoje vale dormir mais cedo, às ${hhmmL(berco)}. Cedo demais não existe quando o bebê está cansado.`;
  }

  // Hora escolhida pela mãe para hoje: vale exatamente ela
  if (fixo) { berco = alvoBerco; nota = `Hoje a noite começa às ${hhmmL(berco)}, como você escolheu. Amanhã o plano volta ao normal.`; }
  // Um ajuste nunca põe a hora de dormir no passado: se o dia ainda não acabou, no mínimo dá tempo do ritual
  const ultAntes = ev.at(-1);
  const jaDormiu = !!ultAntes && ultAntes.e === "dorme" && ultAntes.t >= d0 + 17 * 60 * MIN;
  if (!fixo && !jaDormiu && berco < agora + (ritualMin + 10) * MIN && agora < alvoBerco) {
    berco = Math.min(alvoBerco, arred5(agora + (ritualMin + 10) * MIN));
    nota = `Hoje vale dormir mais cedo, às ${hhmmL(berco)}. Cedo demais não existe quando o bebê está cansado.`;
  }

  // Acordado demais: a soneca planejada passou sem acontecer (ou não pegou) e o bebê está bem além
  // da janela máxima da idade. Em vez de esperar a noite em silêncio, o app propõe uma soneca curtinha
  // agora ou, se já está perto da noite, adianta a hora de dormir.
  let cansado: { desde: number; maxMin: number; sonecaAgora: boolean; bercoCedo: number } | null = null;
  {
    const ultEv = ev.at(-1);
    const hAgora = new Date(agora).getHours() + new Date(agora).getMinutes() / 60;
    // só com um despertar registrado hoje: sem registros, o app não sabe se o bebê cochilou
    const ultimaAcorda = ultEv?.e === "acorda" && ultEv.t >= d0 + 4 * 60 * MIN ? ultEv.t : null;
    const maxA = janelaPara(meses).a;
    const ritualPrev = berco - ritualMin * MIN;
    if (!fixo && ultimaAcorda && hAgora >= 7 && agora < ritualPrev - 10 * MIN && agora - ultimaAcorda > (maxA + 20) * MIN) {
      const prox = blocos.find((b) => b.tipo === "soneca" && !b.real && b.estado !== "passou" && (b.fim ?? b.ini) > agora);
      if (!prox || prox.ini - agora > 30 * MIN) {
        const bercoCedo = arred5(Math.max(agora + (ritualMin + 15) * MIN, alvoBerco - 150 * MIN));
        const ini = Math.floor(agora / (5 * MIN)) * 5 * MIN, fim = ini + 30 * MIN;
        const cabe = ritualPrev - fim >= janelaPara(meses).de * 0.6 * MIN;
        if (cabe) {
          if (prox) blocos.splice(blocos.indexOf(prox), 1);
          blocos.push({ id: "cansado", tipo: "soneca", titulo: "Soneca curtinha", ini, fim, real: false, estado: "agora" });
          blocos.sort((a, b) => a.ini - b.ini);
        } else if (bercoCedo < berco) {
          berco = bercoCedo;
        }
        cansado = { desde: ultimaAcorda, maxMin: maxA, sonecaAgora: cabe, bercoCedo };
        nota = cabe
          ? `Uma soneca curtinha agora, de 20 a 30 minutos, ajuda a chegar bem na noite. Se não pegar, tudo bem: adiante a noite para ${hhmmL(bercoCedo)}.`
          : `Hoje vale adiantar a noite para ${hhmmL(berco)}. Cansaço demais deixa o sono mais agitado, e cedo demais não existe quando o bebê está exausto.`;
      }
    }
  }

  const ritual = berco - ritualMin * MIN;
  // nenhuma soneca planejada invade o fim do dia: precisa de pelo menos 20 min livres antes do ritual
  const limiteSoneca = ritual - 20 * MIN;
  for (let i = blocos.length - 1; i >= 0; i--) {
    const b = blocos[i];
    if (b.tipo !== "soneca" || b.real) continue;
    if (b.ini >= limiteSoneca - 15 * MIN) blocos.splice(i, 1);
    else if ((b.fim ?? 0) > limiteSoneca) { b.fim = limiteSoneca; b.estado = est(b.ini, b.fim); }
  }

  // Soneca real ainda em curso que avançaria sobre o ritual: a previsão termina no começo do ritual
  for (const b of blocos) {
    if (b.tipo === "soneca" && b.real && b.emCurso && (b.fim ?? 0) > ritual) {
      b.fim = Math.max(b.ini + 15 * MIN, ritual);
      nota = `Se ainda estiver dormindo, acorde com calma até ${hhmmL(ritual)} para o ritual da noite.`;
    }
  }

  const ult = ev.at(-1);
  const noite = !!ult && ult.e === "dorme" && ult.t >= Math.min(ritual - 60 * MIN, d0 + 19 * 60 * MIN);
  blocos.push({ id: "ritual", tipo: "ritual", titulo: "Ritual da noite", ini: ritual, fim: berco, real: false, estado: noite ? "feito" : agora >= ritual - 10 * MIN && agora < berco + 30 * MIN ? "agora" : agora > berco + 30 * MIN ? "passou" : "proximo" });
  blocos.push({ id: "berco", tipo: "berco", titulo: "No berço", ini: berco, real: noite, estado: noite ? "feito" : agora >= berco - 5 * MIN ? "agora" : "proximo" });

  // Primeiro dia: o que estava planejado antes de a mãe começar não aparece como pendência
  let antesDoInicio = 0;
  if (inicioT && inicioT >= d0) {
    for (let i = blocos.length - 1; i >= 0; i--) {
      const b = blocos[i];
      if (!b.real && b.estado === "passou" && (b.fim ?? b.ini) <= inicioT) { blocos.splice(i, 1); antesDoInicio++; }
    }
  }

  // Numeração na ordem em que aparecem: no primeiro dia, a primeira soneca que a mãe vê é a "Soneca 1"
  let num = 0;
  for (const b of blocos) if (b.tipo === "soneca" && /^Soneca \d+$/.test(b.titulo)) b.titulo = `Soneca ${++num}`;

  // Só um bloco "agora": o primeiro que estiver nesse estado
  let achou = false;
  for (const b of blocos) { if (b.estado === "agora") { if (achou) b.estado = "proximo"; achou = true; } }

  // O que está acontecendo agora, para a tela mostrar o destaque certo
  const h = new Date(agora).getHours();
  let situacao: Situacao = { tipo: "dia" };
  if (h < 6) {
    situacao = ult && ult.e === "acorda" && agora - ult.t < 3 * 60 * MIN && ult.t > d0 - 6 * 60 * MIN ? { tipo: "madrugada", desde: ult.t } : { tipo: "noite", desde: ult?.e === "dorme" ? ult.t : undefined };
  } else if (noite && h >= 17) {
    situacao = { tipo: "noite", desde: ult!.t };
  }
  return { blocos, berco, nota, n, win, dur, situacao, antesDoInicio, novinho, recem, cansado, janelaMax: win[n] };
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
