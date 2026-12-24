import { useEffect, useState } from "react";
import { del, get, set } from "idb-keyval";
import { useLocal, hojeISO, pad } from "./store";

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

/* ---------- Registros do dia (exceto sono, que fica no diário) ---------- */
export type TipoReg = "mamada" | "fralda" | "remedio" | "temp" | "nota";
export type Registro = { id: string; t: number; tipo: TipoReg; dados: Record<string, any> };
export function useRegistros() {
  const [regs, setRegs] = useLocal<Registro[]>("ac_regs", []);
  return {
    regs: [...regs].sort((a, b) => b.t - a.t),
    add: (r: Omit<Registro, "id">) => setRegs((p) => [...p, { ...r, id: uid() }]),
    remover: (id: string) => setRegs((p) => p.filter((x) => x.id !== id)),
  };
}

/* ---------- Agenda ---------- */
export type TipoEvento = "consulta" | "vacina" | "exame" | "remedio" | "outro";
export type Evento = {
  id: string; tipo: TipoEvento; titulo: string; data: string; hora: string; local?: string; notas?: string;
  lembrete: number; // minutos antes (0 = sem)
  repetir?: "nao" | "diario" | "semanal" | "mensal";
  feito?: boolean;
};
export const TIPOS_EVENTO: Record<TipoEvento, { nome: string; emoji: string; cor: string }> = {
  consulta: { nome: "Consulta", emoji: "🩺", cor: "bg-azul-t" },
  vacina: { nome: "Vacina", emoji: "💉", cor: "bg-salvia-t" },
  exame: { nome: "Exame", emoji: "🔬", cor: "bg-lilas-t" },
  remedio: { nome: "Remédio", emoji: "💊", cor: "bg-rosa-t" },
  outro: { nome: "Outro", emoji: "📌", cor: "bg-manteiga-t" },
};
export function useAgenda() {
  const [evs, setEvs] = useLocal<Evento[]>("ac_agenda", []);
  return {
    eventos: [...evs].sort((a, b) => (a.data + a.hora).localeCompare(b.data + b.hora)),
    salvar: (e: Evento) => setEvs((p) => (p.some((x) => x.id === e.id) ? p.map((x) => (x.id === e.id ? e : x)) : [...p, e])),
    remover: (id: string) => setEvs((p) => p.filter((x) => x.id !== id)),
  };
}
/** O evento acontece neste dia? (considera repetição) */
export function ocorreEm(e: Evento, dia: string) {
  if (e.data === dia) return true;
  if (!e.repetir || e.repetir === "nao" || dia < e.data) return false;
  const a = new Date(e.data + "T12:00:00"), b = new Date(dia + "T12:00:00");
  if (e.repetir === "diario") return true;
  if (e.repetir === "semanal") return Math.round((b.getTime() - a.getTime()) / 864e5) % 7 === 0;
  if (e.repetir === "mensal") return a.getDate() === b.getDate();
  return false;
}

/* ---------- Anotações e perguntas ao pediatra ---------- */
export type Nota = { id: string; t: number; texto: string; pergunta?: boolean; resolvida?: boolean };
export function useNotas() {
  const [ns, setNs] = useLocal<Nota[]>("ac_notas", []);
  return {
    notas: [...ns].sort((a, b) => b.t - a.t),
    add: (n: Omit<Nota, "id" | "t">) => setNs((p) => [...p, { ...n, id: uid(), t: Date.now() }]),
    atualizar: (id: string, d: Partial<Nota>) => setNs((p) => p.map((x) => (x.id === id ? { ...x, ...d } : x))),
    remover: (id: string) => setNs((p) => p.filter((x) => x.id !== id)),
  };
}

/* ---------- Saúde ---------- */
export type Documento = { id: string; t: number; titulo: string; tipo: "receita" | "exame" | "laudo" | "vacina" | "outro"; data: string; pdf?: boolean };
export type Remedio = { id: string; nome: string; dose: string; intervaloH: number; ate?: string; ativo: boolean };
export type Vacina = { id: string; nome: string; data: string; obs?: string };
export type Medida = { id: string; data: string; peso?: number; altura?: number; cabeca?: number };
export const useDocs = () => useLocal<Documento[]>("ac_docs", []);
export const useRemedios = () => useLocal<Remedio[]>("ac_remedios", []);
export const useVacinas = () => useLocal<Vacina[]>("ac_vacinas", []);
export const useMedidas = () => useLocal<Medida[]>("ac_medidas", []);

/* ---------- Fotos (IndexedDB, só no aparelho) ---------- */
/** Reduz a foto para caber bem no aparelho (lado maior 1600 px, JPEG). */
export async function comprimir(arq: File, lado = 1600): Promise<Blob> {
  const url = URL.createObjectURL(arq);
  try {
    const img = await new Promise<HTMLImageElement>((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = url; });
    const k = Math.min(1, lado / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise<Blob>((ok) => c.toBlob((b) => ok(b ?? arq), "image/jpeg", 0.85));
  } catch {
    return arq;
  } finally {
    URL.revokeObjectURL(url);
  }
}
export const salvarFoto = (id: string, b: Blob) => set(`foto:${id}`, b);
export const apagarFoto = (id: string) => del(`foto:${id}`);
export function useFoto(id?: string | null) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let u: string | null = null, vivo = true;
    if (!id) { setUrl(null); return; }
    get(`foto:${id}`).then((b) => { if (vivo && b) { u = URL.createObjectURL(b as Blob); setUrl(u); } });
    const h = (e: Event) => { if ((e as CustomEvent).detail === `foto:${id}`) get(`foto:${id}`).then((b) => { if (vivo && b) { if (u) URL.revokeObjectURL(u); u = URL.createObjectURL(b as Blob); setUrl(u); } }); };
    window.addEventListener("ac-foto", h);
    return () => { vivo = false; if (u) URL.revokeObjectURL(u); window.removeEventListener("ac-foto", h); };
  }, [id]);
  return url;
}
export const avisarFoto = (id: string) => window.dispatchEvent(new CustomEvent("ac-foto", { detail: `foto:${id}` }));
export async function compartilharFoto(id: string, titulo: string) {
  const b = (await get(`foto:${id}`)) as Blob | undefined;
  if (!b) return false;
  const pdf = b.type === "application/pdf";
  const f = new File([b], `${titulo.replace(/[^\p{L}\p{N} _-]/gu, "") || "documento"}.${pdf ? "pdf" : "jpg"}`, { type: pdf ? "application/pdf" : "image/jpeg" });
  if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f], title: titulo }); return true; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click();
  return true;
}

/* ---------- Datas ---------- */
export const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export const DIAS_SEM = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
export const isoDe = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function dataBonita(iso: string) {
  const hoje = hojeISO();
  const am = new Date(); am.setDate(am.getDate() + 1);
  if (iso === hoje) return "Hoje";
  if (iso === isoDe(am)) return "Amanhã";
  const d = new Date(iso + "T12:00:00");
  return `${DIAS_SEM[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`;
}
