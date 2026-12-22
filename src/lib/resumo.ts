import { hojeISO, ls } from "./store";
import { idadeTexto, sessoes, type Evento as Sono } from "./sono";
import type { Medida, Nota, Registro, Remedio, Vacina } from "./dados";
import { VACINAS_CRIANCA } from "./vacinas";

const DIAS = 14;
/** jsPDF usa fontes Latin-1: tira emojis e símbolos que não imprimem. */
const limpa = (s: unknown) => String(s ?? "").replace(/[–—]/g, "-").replace(/[^\u0000-\u00ff]/g, "").replace(/\s+/g, " ").trim();
const n1 = (v: number) => v.toFixed(1).replace(".", ",");
const hm = (min: number) => { const h = Math.floor(min / 60), m = Math.round(min % 60); return h ? `${h}h${m ? String(m).padStart(2, "0") : ""}` : `${m} min`; };
const dataBR = (t: number | string) => new Date(typeof t === "string" ? t + "T12:00:00" : t).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
const horaBR = (t: number) => new Date(t).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

export async function gerarResumo() {
  const { jsPDF } = await import("jspdf");
  const bebe = ls.get<{ nome: string; nasc: string } | null>("ac_bebe", null);
  const nome = limpa(bebe?.nome || "Bebê");
  const fimDia = new Date(); fimDia.setHours(24, 0, 0, 0);
  const ini = fimDia.getTime() - DIAS * 864e5;
  const dias = Array.from({ length: DIAS }, (_, k) => ini + k * 864e5);

  const ev = ls.get<Sono[]>("ac_diario", []);
  const regs = ls.get<Registro[]>("ac_regs", []).filter((r) => r.t >= ini);
  const notas = ls.get<Nota[]>("ac_notas", []);
  const meds = [...ls.get<Medida[]>("ac_medidas", [])].sort((a, b) => a.data.localeCompare(b.data));
  const rems = ls.get<Remedio[]>("ac_remedios", []).filter((r) => r.ativo && (!r.ate || r.ate >= hojeISO()));
  const vacSus = ls.get<Record<string, { data: string }>>("ac_vac_sus", {});
  const vacExtra = ls.get<Vacina[]>("ac_vacinas", []);
  const checkins = ls.get<Record<string, { lat: number; desp: number }>>("ac_checkins", {});

  // Sono por dia
  const ses = sessoes(ev);
  const sonoDia = dias.map((d) => ses.reduce((a, [i, f]) => a + Math.max(0, Math.min(f, d + 864e5) - Math.max(i, d)), 0) / 6e4);
  const comSono = sonoDia.slice(0, -1).filter((x) => x > 0); // hoje ainda não terminou
  const sonecasDia = dias.map((d) => ses.filter(([i]) => i >= d && i < d + 864e5 && new Date(i).getHours() >= 6 && new Date(i).getHours() < 19).length);
  const desp = dias.map((d) => ev.filter((x) => x.e === "acorda" && x.t >= d - 4 * 36e5 && x.t < d + 5 * 36e5 && (new Date(x.t).getHours() >= 20 || new Date(x.t).getHours() < 5)).length);
  const despCheck = Object.entries(checkins).filter(([d]) => new Date(d + "T12:00:00").getTime() >= ini).map(([, c]) => c.desp);

  // Alimentação e fraldas
  const mam = regs.filter((r) => r.tipo === "mamada");
  const peito = mam.filter((r) => r.dados.modo === "peito");
  const mamadeira = mam.filter((r) => r.dados.modo === "mamadeira");
  const comida = mam.filter((r) => r.dados.modo === "comida");
  const diasComMam = new Set(mam.map((r) => new Date(r.t).toDateString())).size || 1;
  const fr = regs.filter((r) => r.tipo === "fralda");
  const diasComFr = new Set(fr.map((r) => new Date(r.t).toDateString())).size || 1;
  const xixi = fr.filter((r) => r.dados.tipo !== "coco").length, coco = fr.filter((r) => r.dados.tipo !== "xixi").length;
  const temps = regs.filter((r) => r.tipo === "temp").sort((a, b) => a.t - b.t);
  const remDados = regs.filter((r) => r.tipo === "remedio");
  const porRem = new Map<string, { n: number; ult: number; dose: string }>();
  for (const r of remDados) { const k = limpa(r.dados.nome); const a = porRem.get(k) ?? { n: 0, ult: 0, dose: limpa(r.dados.dose) }; a.n++; a.ult = Math.max(a.ult, r.t); porRem.set(k, a); }

  /* ---------- Desenho ---------- */
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = 210, M = 16, L = W - 2 * M;
  let y = 0;
  const rosa: [number, number, number] = [232, 144, 159], ameixa: [number, number, number] = [74, 58, 68], suave: [number, number, number] = [125, 106, 116];
  const cabecalho = () => {
    doc.setFillColor(251, 225, 229); doc.rect(0, 0, W, 30, "F");
    doc.setTextColor(...ameixa); doc.setFont("helvetica", "bold"); doc.setFontSize(18);
    doc.text(`Resumo para o pediatra - ${nome}`, M, 14);
    doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(...suave);
    const idade = bebe?.nasc ? `${limpa(idadeTexto(bebe.nasc))} (nasceu em ${new Date(bebe.nasc + "T12:00:00").toLocaleDateString("pt-BR")})` : "";
    doc.text(`${idade}   |   Período: ${dataBR(ini)} a ${dataBR(fimDia.getTime() - 1)}   |   Gerado em ${new Date().toLocaleDateString("pt-BR")}`, M, 22);
    y = 40;
  };
  const precisa = (h: number) => { if (y + h > 282) { doc.addPage(); cabecalho(); } };
  const titulo = (t: string) => {
    precisa(14);
    doc.setFillColor(...rosa); doc.roundedRect(M, y - 4.5, 2.2, 6, 1, 1, "F");
    doc.setFont("helvetica", "bold"); doc.setFontSize(12.5); doc.setTextColor(...ameixa); doc.text(t, M + 5, y); y += 7;
  };
  const linha = (t: string, opts: { bold?: boolean; cor?: [number, number, number]; recuo?: number } = {}) => {
    doc.setFont("helvetica", opts.bold ? "bold" : "normal"); doc.setFontSize(10.5); doc.setTextColor(...(opts.cor ?? ameixa));
    const ls_ = doc.splitTextToSize(limpa(t), L - (opts.recuo ?? 0));
    precisa(ls_.length * 5 + 1);
    doc.text(ls_, M + (opts.recuo ?? 0), y); y += ls_.length * 5 + 0.6;
  };
  const vazio = () => linha("Sem registros no período.", { cor: suave });
  const kpis = (itens: [string, string][]) => {
    precisa(20);
    const w = (L - (itens.length - 1) * 4) / itens.length;
    itens.forEach(([v, r], k) => {
      const x = M + k * (w + 4);
      doc.setFillColor(253, 243, 239); doc.roundedRect(x, y, w, 16, 3, 3, "F");
      doc.setFont("helvetica", "bold"); doc.setFontSize(13); doc.setTextColor(...ameixa); doc.text(limpa(v), x + 4, y + 7.5);
      doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(...suave); doc.text(limpa(r), x + 4, y + 12.5);
    });
    y += 21;
  };

  cabecalho();

  // Crescimento
  titulo("Crescimento");
  if (meds.length) {
    const u = meds.at(-1)!, a = meds.length > 1 ? meds.at(-2)! : null;
    kpis([[u.peso ? `${n1(u.peso)} kg` : "-", "peso"], [u.altura ? `${n1(u.altura)} cm` : "-", "altura"], [u.cabeca ? `${n1(u.cabeca)} cm` : "-", "perímetro cefálico"], [dataBR(u.data), "última medida"]]);
    if (a?.peso && u.peso) {
      const d = (new Date(u.data).getTime() - new Date(a.data).getTime()) / 864e5;
      linha(`Desde ${dataBR(a.data)}: ${u.peso >= a.peso ? "+" : ""}${Math.round((u.peso - a.peso) * 1000)} g em ${Math.round(d)} dias${d > 0 ? ` (cerca de ${Math.round(((u.peso - a.peso) * 1000) / d)} g por dia)` : ""}.`, { cor: suave });
    }
  } else vazio();
  y += 2;

  // Sono
  titulo("Sono");
  if (comSono.length) {
    const media = comSono.reduce((a, b) => a + b, 0) / comSono.length;
    const son = sonecasDia.slice(0, -1).filter((_, k) => sonoDia[k] > 0);
    const dsp = despCheck.length ? despCheck.reduce((a, b) => a + b, 0) / despCheck.length : desp.slice(0, -1).filter((_, k) => sonoDia[k] > 0).reduce((a, b) => a + b, 0) / comSono.length;
    kpis([[hm(media), "sono por dia (média)"], [n1(son.reduce((a, b) => a + b, 0) / son.length), "sonecas por dia"], [n1(dsp), "despertares por noite"], [`${comSono.length} de ${DIAS - 1}`, "dias completos registrados"]]);
    // gráfico
    precisa(42);
    const gh = 28, gx = M, gw = L, bw = gw / DIAS - 2, max = Math.max(16 * 60, ...sonoDia);
    doc.setDrawColor(241, 223, 216); doc.line(gx, y + gh, gx + gw, y + gh);
    sonoDia.forEach((v, k) => {
      const h = (v / max) * gh, x = gx + k * (gw / DIAS) + 1;
      doc.setFillColor(...(k === DIAS - 1 ? rosa : ([199, 182, 230] as [number, number, number])));
      if (v > 0) doc.roundedRect(x, y + gh - h, bw, h, 1, 1, "F");
      doc.setFontSize(7); doc.setTextColor(...suave);
      doc.text(dataBR(dias[k]), x + bw / 2, y + gh + 4, { align: "center" });
      if (v > 0) doc.text(hm(v), x + bw / 2, y + gh - h - 1.5, { align: "center" });
    });
    y += gh + 10;
  } else vazio();
  y += 2;

  // Alimentação
  titulo("Alimentação");
  if (mam.length) {
    kpis([
      [n1(mam.length / diasComMam), "mamadas por dia"],
      [peito.length ? `${Math.round(peito.reduce((a, r) => a + (r.dados.min || 0), 0) / peito.length)} min` : "-", "duração média no peito"],
      [mamadeira.length ? `${Math.round(mamadeira.reduce((a, r) => a + (+r.dados.ml || 0), 0) / diasComMam)} ml` : "-", "mamadeira por dia"],
      [String(comida.length), "refeições registradas"],
    ]);
    if (peito.length) { const e = peito.filter((r) => r.dados.lado === "esquerdo").length; linha(`Peito: ${e} vezes o esquerdo e ${peito.length - e} o direito.`, { cor: suave }); }
    if (comida.length) linha(`Comidas: ${[...new Set(comida.map((r) => limpa(r.dados.txt)).filter(Boolean))].slice(0, 12).join(", ")}.`, { cor: suave });
  } else vazio();
  y += 2;

  titulo("Fraldas");
  if (fr.length) kpis([[n1(fr.length / diasComFr), "trocas por dia"], [n1(xixi / diasComFr), "com xixi por dia"], [n1(coco / diasComFr), "com cocô por dia"]]);
  else vazio();
  y += 2;

  // Temperatura
  titulo("Temperatura e febre");
  if (temps.length) {
    const febres = temps.filter((r) => +r.dados.c >= 37.8);
    linha(febres.length ? `${febres.length} medida(s) com febre (37,8 °C ou mais) no período.` : "Nenhuma febre registrada no período.", { bold: true, cor: febres.length ? ([201, 106, 123] as [number, number, number]) : ameixa });
    for (const r of temps.slice(-12)) linha(`${dataBR(r.t)} às ${horaBR(r.t)}: ${n1(+r.dados.c)} °C${+r.dados.c >= 37.8 ? "  (febre)" : ""}`, { recuo: 3 });
  } else vazio();
  y += 2;

  // Remédios
  titulo("Remédios");
  if (rems.length) { linha("Em uso agora:", { bold: true }); for (const r of rems) linha(`${r.nome}: ${r.dose}, a cada ${r.intervaloH}h${r.ate ? `, até ${dataBR(r.ate)}` : ""}`, { recuo: 3 }); }
  if (porRem.size) { linha("Doses dadas no período:", { bold: true }); for (const [k, v] of porRem) linha(`${k} ${v.dose ? `(${v.dose})` : ""}: ${v.n} dose(s), a última em ${dataBR(v.ult)} às ${horaBR(v.ult)}`, { recuo: 3 }); }
  if (!rems.length && !porRem.size) vazio();
  y += 2;

  // Vacinas
  titulo("Vacinas registradas no app");
  const aplicadas = [
    ...Object.entries(vacSus).map(([id, v]) => { const d = VACINAS_CRIANCA.find((x) => x.id === id); return d ? { data: v.data, txt: `${d.nome} - ${d.dose}` } : null; }).filter(Boolean) as { data: string; txt: string }[],
    ...vacExtra.map((v) => ({ data: v.data, txt: v.nome + (v.obs ? ` (${v.obs})` : "") })),
  ].sort((a, b) => b.data.localeCompare(a.data));
  if (aplicadas.length) for (const v of aplicadas.slice(0, 10)) linha(`${dataBR(v.data)}/${v.data.slice(2, 4)}: ${v.txt}`, { recuo: 3 });
  else vazio();
  linha("Confira sempre na caderneta de vacinação.", { cor: suave });
  y += 2;

  // Dúvidas
  titulo("Dúvidas para a consulta");
  const duvidas = notas.filter((n) => n.pergunta && !n.resolvida);
  if (duvidas.length) duvidas.forEach((n, k) => linha(`${k + 1}. ${n.texto}`, { recuo: 3 }));
  else linha("Nenhuma dúvida anotada.", { cor: suave });
  const obs = notas.filter((n) => !n.pergunta && n.t >= ini).slice(-8);
  const notasReg = regs.filter((r) => r.tipo === "nota").slice(-8);
  if (obs.length || notasReg.length) {
    y += 2; titulo("Anotações dos pais");
    for (const n of [...obs.map((n) => ({ t: n.t, txt: n.texto })), ...notasReg.map((r) => ({ t: r.t, txt: r.dados.txt ?? r.dados.texto ?? "" }))].sort((a, b) => a.t - b.t))
      linha(`${dataBR(n.t)}: ${n.txt}`, { recuo: 3 });
  }

  // Rodapé
  const total = doc.getNumberOfPages();
  for (let p = 1; p <= total; p++) {
    doc.setPage(p); doc.setFontSize(8); doc.setTextColor(...suave);
    doc.text("Registros feitos pelos pais no app Aconchego. Não substitui a avaliação médica.", M, 290);
    doc.text(`${p}/${total}`, W - M, 290, { align: "right" });
  }
  return new File([doc.output("blob")], `Resumo ${nome} ${hojeISO()}.pdf`.replace(/[^\p{L}\p{N} ._-]/gu, ""), { type: "application/pdf" });
}

/** Gera e envia (WhatsApp, e-mail, arquivos) ou abre o PDF. */
export async function compartilharResumo() {
  const f = await gerarResumo();
  if (navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f], title: f.name }); return; }
    catch (e) { if ((e as Error).name === "AbortError") return; }
  }
  const url = URL.createObjectURL(f);
  const a = document.createElement("a"); a.href = url; a.download = f.name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
