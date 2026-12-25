export type Evento = { t: number; e: "dorme" | "acorda" };

export const JANELAS = [
  { ate: 1, de: 35, a: 60, son: "4 a 6 ou mais", tot: "14 a 17 horas", rot: "até 1 mês" },
  { ate: 3, de: 60, a: 90, son: "4 a 5", tot: "14 a 17 horas", rot: "1 a 3 meses" },
  { ate: 5, de: 75, a: 120, son: "3 a 4", tot: "12 a 16 horas", rot: "3 a 5 meses" },
  { ate: 7, de: 120, a: 180, son: "3", tot: "12 a 16 horas", rot: "5 a 7 meses" },
  { ate: 10, de: 150, a: 210, son: "2 a 3", tot: "12 a 16 horas", rot: "7 a 10 meses" },
  { ate: 14, de: 180, a: 240, son: "2", tot: "11 a 14 horas", rot: "10 a 14 meses" },
  { ate: 99, de: 240, a: 360, son: "1", tot: "11 a 14 horas", rot: "14 a 24 meses" },
];

export const janelaPara = (meses: number) => JANELAS.find((x) => meses < x.ate) ?? JANELAS[JANELAS.length - 1];

export function idadeMeses(nasc?: string | null) {
  if (!nasc) return null;
  const n = new Date(nasc + "T12:00:00").getTime();
  return (Date.now() - n) / (1000 * 60 * 60 * 24 * 30.4375);
}

export function idadeTexto(nasc?: string | null) {
  if (!nasc) return "";
  const n = new Date(nasc + "T12:00:00"), h = new Date();
  let meses = (h.getFullYear() - n.getFullYear()) * 12 + (h.getMonth() - n.getMonth());
  let dias = h.getDate() - n.getDate();
  if (dias < 0) {
    meses -= 1;
    dias += new Date(h.getFullYear(), h.getMonth(), 0).getDate();
  }
  if (meses < 0) return "";
  if (meses === 0) {
    const sem = Math.floor(dias / 7);
    return sem >= 1 ? `${sem} semana${sem > 1 ? "s" : ""}` : dias === 0 ? "nasceu hoje 💗" : `${dias} dia${dias === 1 ? "" : "s"}`;
  }
  if (meses >= 24) return `${Math.floor(meses / 12)} anos`;
  // depois de 1 ano, "1 ano e 6 meses" cabe no selo do topo até em celular pequeno
  if (meses >= 12) return meses === 12 ? "1 ano" : `1 ano e ${meses - 12} ${meses - 12 === 1 ? "mês" : "meses"}`;
  const sem = Math.floor(dias / 7);
  return `${meses} ${meses === 1 ? "mês" : "meses"}${sem ? ` e ${sem} semana${sem > 1 ? "s" : ""}` : ""}`;
}

export function sessoes(ev: Evento[]) {
  const s: [number, number, boolean][] = [];
  let ini: number | null = null;
  for (const x of [...ev].sort((a, b) => a.t - b.t)) {
    if (x.e === "dorme") ini = x.t;
    else if (ini !== null) {
      s.push([ini, x.t, false]);
      ini = null;
    }
  }
  if (ini !== null) s.push([ini, Date.now(), true]);
  return s;
}

export const sonoEntre = (ev: Evento[], a: number, b: number) =>
  sessoes(ev).reduce((acc, [i, f]) => acc + Math.max(0, Math.min(f, b) - Math.max(i, a)), 0) / 6e4;

export function resumo24h(ev: Evento[]) {
  const agora = Date.now(), de = agora - 864e5;
  const total = sonoEntre(ev, de, agora);
  const sonecas = sessoes(ev).filter(([i]) => {
    const h = new Date(i).getHours();
    return i >= de && h >= 6 && h < 19;
  }).length;
  const desp = ev.filter((x) => {
    const h = new Date(x.t).getHours();
    return x.e === "acorda" && x.t >= de && (h >= 20 || h < 5);
  }).length;
  return { total, sonecas, desp };
}

export const dormindo = (ev: Evento[]) => {
  const o = [...ev].sort((a, b) => a.t - b.t);
  return o.length > 0 && o[o.length - 1].e === "dorme";
};

export const ultimo = (ev: Evento[]) => [...ev].sort((a, b) => a.t - b.t).at(-1);
