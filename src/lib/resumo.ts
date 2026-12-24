import { confirmar } from "../ui";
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
  const vacSus = ls.get<Record<string, { data: string; lote?: boolean }>>("ac_vac_sus", {});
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
  const sexo = (bebe as { sexo?: string } | null)?.sexo;
  type RGB = [number, number, number];
  // cor do relatório pelo sexo do bebê: rosa para menina, azul para menino, lilás quando não informado
  const COR: RGB = sexo === "menina" ? [205, 92, 125] : sexo === "menino" ? [46, 112, 190] : [111, 95, 200];
  const CLARA: RGB = sexo === "menina" ? [252, 236, 241] : sexo === "menino" ? [232, 241, 252] : [240, 237, 252];
  const TINTA: RGB = [38, 38, 50], CINZA: RGB = [105, 105, 120], LINHA: RGB = [222, 222, 230], ALERTA: RGB = [196, 52, 64];
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = 210, M = 18, L = W - 2 * M;
  let y = 0;
  const pl = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
  const dataLonga = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("pt-BR");
  const dataT = (t: number) => new Date(t).toLocaleDateString("pt-BR");
  let secao = 0;

  const faixa = () => { doc.setFillColor(...COR); doc.rect(0, 0, W, 3.2, "F"); };
  const cabecalho = (primeira: boolean) => {
    faixa();
    doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.setTextColor(...COR); doc.text("Aconchego", M, 12);
    doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(...CINZA);
    doc.text("Relatório para consulta pediátrica", W - M, 12, { align: "right" });
    if (!primeira) { doc.setDrawColor(...LINHA); doc.line(M, 15.5, W - M, 15.5); doc.setFontSize(9); doc.text(`${nome} · continuação`, M, 21); y = 30; return; }
    doc.setFont("helvetica", "bold"); doc.setFontSize(20); doc.setTextColor(...TINTA); doc.text("Resumo de acompanhamento", M, 26);
    doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(...CINZA);
    doc.text(`Registros dos últimos ${DIAS} dias feitos pelos responsáveis. Documento informativo, não é laudo médico.`, M, 32);
    // ficha do paciente
    const fy = 38, fh = 27;
    doc.setFillColor(...CLARA); doc.roundedRect(M, fy, L, fh, 2.5, 2.5, "F");
    const campos: [string, string][] = [
      ["Paciente", nome],
      ["Sexo", sexo === "menina" ? "Feminino" : sexo === "menino" ? "Masculino" : "Não informado"],
      ["Data de nascimento", bebe?.nasc ? dataLonga(bebe.nasc) : "-"],
      ["Idade", bebe?.nasc ? limpa(idadeTexto(bebe.nasc)).replace(/^./, (c) => c.toUpperCase()) : "-"],
      ["Período analisado", `${dataT(ini)} a ${dataT(fimDia.getTime() - 1)}`],
      ["Emitido em", `${new Date().toLocaleDateString("pt-BR")} às ${horaBR(Date.now())}`],
    ];
    campos.forEach(([r, v], k) => {
      const col = k % 2, lin = Math.floor(k / 2);
      const x = M + 5 + col * (L / 2), yy = fy + 7 + lin * 7.5;
      doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(...CINZA); doc.text(r, x, yy);
      doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.setTextColor(...TINTA); doc.text(limpa(v), x + 34, yy);
    });
    y = fy + fh + 10;
  };
  const precisa = (h: number) => { if (y + h > 276) { doc.addPage(); cabecalho(false); } };
  const titulo = (t: string) => {
    precisa(18); secao++;
    doc.setFont("helvetica", "bold"); doc.setFontSize(12.5); doc.setTextColor(...COR); doc.text(`${secao}. ${t}`, M, y);
    doc.setDrawColor(...COR); doc.setLineWidth(0.4); doc.line(M, y + 2, W - M, y + 2); doc.setLineWidth(0.2);
    y += 8;
  };
  const texto = (t: string, opts: { bold?: boolean; cor?: RGB; recuo?: number; tam?: number } = {}) => {
    doc.setFont("helvetica", opts.bold ? "bold" : "normal"); doc.setFontSize(opts.tam ?? 10); doc.setTextColor(...(opts.cor ?? TINTA));
    const ls_ = doc.splitTextToSize(limpa(t), L - (opts.recuo ?? 0));
    precisa(ls_.length * 4.8 + 1);
    doc.text(ls_, M + (opts.recuo ?? 0), y); y += ls_.length * 4.8 + 1;
  };
  const vazio = (t = "Sem registros no período.") => texto(t, { cor: CINZA });
  const indicadores = (itens: [string, string][]) => {
    precisa(22);
    const gap = 3.5, w = (L - (itens.length - 1) * gap) / itens.length;
    itens.forEach(([v, r], k) => {
      const x = M + k * (w + gap);
      doc.setDrawColor(...LINHA); doc.setFillColor(255, 255, 255); doc.roundedRect(x, y, w, 17, 2, 2, "FD");
      doc.setFillColor(...COR); doc.rect(x, y + 3, 0.9, 11, "F");
      doc.setFont("helvetica", "bold"); doc.setFontSize(13); doc.setTextColor(...TINTA); doc.text(limpa(v), x + 4.5, y + 8);
      doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(...CINZA); doc.text(doc.splitTextToSize(limpa(r), w - 6), x + 4.5, y + 12.8);
    });
    y += 22;
  };
  const tabela = (cab: string[], linhas: string[][], larg: number[], destaque?: (l: string[]) => boolean) => {
    const tw = larg.reduce((a, b) => a + b, 0), k = L / tw, ws = larg.map((x) => x * k);
    const desenhaCab = () => {
      precisa(9);
      doc.setFillColor(...CLARA); doc.rect(M, y - 4.6, L, 7, "F");
      doc.setFont("helvetica", "bold"); doc.setFontSize(8.8); doc.setTextColor(...TINTA);
      let x = M + 2.5; cab.forEach((c, i) => { doc.text(c, x, y); x += ws[i]; });
      y += 6;
    };
    desenhaCab();
    for (const l of linhas) {
      const cel = l.map((c, i) => doc.splitTextToSize(limpa(c), ws[i] - 4));
      const h = Math.max(...cel.map((c) => c.length)) * 4.4 + 2;
      if (y + h > 276) { doc.addPage(); cabecalho(false); desenhaCab(); }
      const alerta = destaque?.(l);
      doc.setFont("helvetica", alerta ? "bold" : "normal"); doc.setFontSize(9.2); doc.setTextColor(...(alerta ? ALERTA : TINTA));
      let x = M + 2.5; cel.forEach((c, i) => { doc.text(c, x, y); x += ws[i]; });
      y += h - 1.2; doc.setDrawColor(...LINHA); doc.line(M, y - 3.2, W - M, y - 3.2); y += 1.2;
    }
    y += 2;
  };

  cabecalho(true);

  // 1. Crescimento
  titulo("Crescimento");
  if (meds.length) {
    const u = meds.at(-1)!, a = meds.length > 1 ? meds.at(-2)! : null;
    indicadores([[u.peso ? `${n1(u.peso)} kg` : "-", "Peso"], [u.altura ? `${n1(u.altura)} cm` : "-", "Comprimento"], [u.cabeca ? `${n1(u.cabeca)} cm` : "-", "Perímetro cefálico"], [dataLonga(u.data), "Data da medição"]]);
    if (a?.peso && u.peso) {
      const d = Math.round((new Date(u.data).getTime() - new Date(a.data).getTime()) / 864e5);
      const g = Math.round((u.peso - a.peso) * 1000);
      texto(`Variação de peso desde ${dataLonga(a.data)}: ${g >= 0 ? "+" : ""}${g} g em ${pl(d, "dia", "dias")}${d > 0 ? ` (média de ${Math.round(g / d)} g por dia).` : "."}`, { cor: CINZA, tam: 9.5 });
    }
  } else vazio("Nenhuma medida registrada.");
  y += 4;

  // 2. Sono
  titulo("Sono");
  if (comSono.length) {
    const media = comSono.reduce((a, b) => a + b, 0) / comSono.length;
    const son = sonecasDia.slice(0, -1).filter((_, k) => sonoDia[k] > 0);
    const mediaSon = son.length ? son.reduce((a, b) => a + b, 0) / son.length : 0;
    const dsp = despCheck.length ? despCheck.reduce((a, b) => a + b, 0) / despCheck.length : desp.slice(0, -1).filter((_, k) => sonoDia[k] > 0).reduce((a, b) => a + b, 0) / comSono.length;
    indicadores([[hm(media), "Média de sono em 24 h"], [mediaSon ? n1(mediaSon) : "-", "Sonecas por dia"], [n1(dsp), "Despertares por noite"], [`${comSono.length} de ${DIAS - 1}`, "Dias com registro completo"]]);
    precisa(44);
    doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(...CINZA); doc.text("Horas de sono por dia", M, y); y += 4;
    const gh = 28, gw = L, bw = gw / DIAS - 2.2, max = Math.max(16 * 60, ...sonoDia);
    doc.setDrawColor(...LINHA); doc.line(M, y + gh, M + gw, y + gh);
    sonoDia.forEach((v, k) => {
      const h = (v / max) * gh, x = M + k * (gw / DIAS) + 1.1;
      doc.setFillColor(...(k === DIAS - 1 ? CLARA : COR));
      if (v > 0) doc.rect(x, y + gh - h, bw, h, "F");
      doc.setFontSize(7); doc.setTextColor(...CINZA);
      doc.text(dataBR(dias[k]), x + bw / 2, y + gh + 4, { align: "center" });
      if (v > 0) { doc.setTextColor(...TINTA); doc.text(hm(v), x + bw / 2, y + gh - h - 1.5, { align: "center" }); }
    });
    y += gh + 8;
    texto("O último dia aparece mais claro porque ainda está em andamento.", { cor: CINZA, tam: 8.5 });
  } else vazio();
  y += 4;

  // 3. Alimentação
  titulo("Alimentação");
  if (mam.length) {
    indicadores([
      [n1(mam.length / diasComMam), "Mamadas por dia"],
      [peito.length ? `${Math.round(peito.reduce((a, r) => a + (r.dados.min || 0), 0) / peito.length)} min` : "-", "Duração média no peito"],
      [mamadeira.length ? `${Math.round(mamadeira.reduce((a, r) => a + (+r.dados.ml || 0), 0) / diasComMam)} ml` : "-", "Mamadeira por dia"],
      [String(comida.length), "Refeições registradas"],
    ]);
    if (peito.length) {
      const e = peito.filter((r) => /^e/i.test(String(r.dados.lado))).length, d = peito.length - e;
      texto(`Aleitamento materno: ${pl(peito.length, "mamada registrada", "mamadas registradas")} (${pl(e, "vez", "vezes")} no seio esquerdo e ${pl(d, "vez", "vezes")} no direito).`, { cor: CINZA, tam: 9.5 });
    }
    if (comida.length) texto(`Alimentos oferecidos: ${[...new Set(comida.map((r) => limpa(r.dados.txt)).filter(Boolean))].slice(0, 12).join(", ")}.`, { cor: CINZA, tam: 9.5 });
  } else vazio();
  y += 4;

  // 4. Eliminações
  titulo("Eliminações (fraldas)");
  if (fr.length) indicadores([[n1(fr.length / diasComFr), "Trocas por dia"], [n1(xixi / diasComFr), "Com urina por dia"], [n1(coco / diasComFr), "Com fezes por dia"]]);
  else vazio();
  y += 4;

  // 5. Temperatura
  titulo("Temperatura");
  if (temps.length) {
    const febres = temps.filter((r) => +r.dados.c >= 37.8);
    texto(febres.length ? `${pl(febres.length, "medida", "medidas")} com febre (37,8 °C ou mais) no período.` : "Nenhuma febre registrada no período.", { bold: true, cor: febres.length ? ALERTA : TINTA });
    y += 2;
    tabela(["Data", "Hora", "Temperatura", "Observação"], temps.slice(-12).map((r) => [dataT(r.t), horaBR(r.t), `${n1(+r.dados.c)} °C`, +r.dados.c >= 37.8 ? "Febre" : "-"]), [30, 22, 30, 50], (l) => l[3] === "Febre");
  } else vazio("Nenhuma medida de temperatura no período.");
  y += 2;

  // 6. Medicamentos
  titulo("Medicamentos");
  if (rems.length) {
    texto("Em uso", { bold: true, tam: 10 }); y += 1;
    tabela(["Medicamento", "Dose", "Intervalo", "Até"], rems.map((r) => [r.nome, r.dose || "-", `A cada ${r.intervaloH} h`, r.ate ? dataLonga(r.ate) : "Uso contínuo"]), [46, 30, 28, 28]);
  }
  if (porRem.size) {
    texto("Doses administradas no período", { bold: true, tam: 10 }); y += 1;
    tabela(["Medicamento", "Dose", "Doses", "Última dose"], [...porRem].map(([k, v]) => [k, v.dose || "-", String(v.n), `${dataT(v.ult)} às ${horaBR(v.ult)}`]), [46, 30, 18, 38]);
  }
  if (!rems.length && !porRem.size) vazio("Nenhum medicamento registrado.");
  y += 2;

  // 7. Vacinas
  titulo("Vacinas registradas");
  // Vacinas marcadas de uma vez ("estão em dia?") não têm data real: entram como um resumo, sem datas
  const emLote = Object.entries(vacSus).filter(([, v]) => v.lote).map(([id]) => VACINAS_CRIANCA.find((x) => x.id === id)).filter(Boolean) as typeof VACINAS_CRIANCA;
  if (emLote.length) {
    const ate = Math.max(...emLote.map((v) => v.meses));
    const rotAte = ate === 0 ? "as do nascimento" : ate < 12 ? `até ${ate} ${ate === 1 ? "mês" : "meses"}` : ate % 12 === 0 ? `até ${ate / 12} ${ate === 12 ? "ano" : "anos"}` : `até ${ate} meses`;
    texto(`Calendário do SUS em dia ${rotAte}, segundo os responsáveis (${emLote.length} doses, sem as datas de aplicação).`, { bold: true, tam: 10 });
    y += 1;
  }
  const aplicadas = [
    ...Object.entries(vacSus).filter(([, v]) => !v.lote).map(([id, v]) => { const d = VACINAS_CRIANCA.find((x) => x.id === id); return d ? { data: v.data, nome: d.nome, dose: d.dose, obs: "" } : null; }).filter(Boolean) as { data: string; nome: string; dose: string; obs: string }[],
    ...vacExtra.map((v) => ({ data: v.data, nome: v.nome, dose: "-", obs: v.obs ?? "" })),
  ].sort((a, b) => b.data.localeCompare(a.data));
  if (aplicadas.length) tabela(["Data", "Vacina", "Dose", "Observação"], aplicadas.slice(0, 14).map((v) => [dataLonga(v.data), v.nome, v.dose.replace(/^./, (c) => c.toUpperCase()), v.obs ? v.obs.replace(/^./, (c) => c.toUpperCase()) : "-"]), [24, 52, 28, 36]);
  else if (!emLote.length) vazio("Nenhuma vacina registrada no app.");
  texto("Informação registrada pelos responsáveis. Confirmar na caderneta de vacinação.", { cor: CINZA, tam: 8.5 });
  y += 4;

  // 8. Dúvidas
  titulo("Dúvidas para a consulta");
  const duvidas = notas.filter((n) => n.pergunta && !n.resolvida);
  if (duvidas.length) duvidas.forEach((n, k) => texto(`${k + 1}. ${limpa(n.texto).replace(/^./, (c) => c.toUpperCase())}`, { recuo: 2 }));
  else vazio("Nenhuma dúvida anotada.");
  const obs = notas.filter((n) => !n.pergunta && n.t >= ini).slice(-8);
  const notasReg = regs.filter((r) => r.tipo === "nota").slice(-8);
  if (obs.length || notasReg.length) {
    y += 4; titulo("Observações dos responsáveis");
    tabela(["Data", "Observação"], [...obs.map((n) => ({ t: n.t, txt: n.texto })), ...notasReg.map((r) => ({ t: r.t, txt: r.dados.txt ?? r.dados.texto ?? "" }))].sort((a, b) => a.t - b.t).map((n) => [dataT(n.t), limpa(n.txt).replace(/^./, (c) => c.toUpperCase())]), [24, 116]);
  }

  // Rodapé
  const total = doc.getNumberOfPages();
  for (let p = 1; p <= total; p++) {
    doc.setPage(p); doc.setDrawColor(...LINHA); doc.line(M, 284, W - M, 284);
    doc.setFont("helvetica", "normal"); doc.setFontSize(7.8); doc.setTextColor(...CINZA);
    doc.text("Gerado pelo app Aconchego a partir de registros feitos pelos responsáveis. Não substitui a avaliação médica.", M, 289);
    doc.text(`Página ${p} de ${total}`, W - M, 289, { align: "right" });
  }
  return new File([doc.output("blob")], `Resumo ${nome} ${hojeISO()}.pdf`.replace(/[^\p{L}\p{N} ._-]/gu, ""), { type: "application/pdf" });
}

/** Gera e envia (WhatsApp, e-mail, arquivos) ou abre o PDF. */
export async function compartilharResumo() {
  const ok = await confirmar("Este resumo junta o que você registrou no app nas últimas 2 semanas, para você mostrar na consulta.", {
    titulo: "Antes de gerar o resumo",
    emoji: "📋",
    itens: [
      "É um apanhado dos seus próprios registros: sono, mamadas, fraldas, febres, remédios e dúvidas.",
      "Não é laudo, diagnóstico nem documento médico, e não foi feito por um profissional de saúde.",
      "Serve para a sua pediatra entender melhor a rotina do bebê e conduzir o acompanhamento.",
    ],
    ok: "Entendi, gerar o resumo",
    cancelar: "Agora não",
  });
  if (!ok) return;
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
