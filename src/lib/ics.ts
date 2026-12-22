import type { Evento } from "./dados";
import { TIPOS_EVENTO } from "./dados";

const p = (n: number) => String(n).padStart(2, "0");
const carimbo = (d: Date) => `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}T${p(d.getUTCHours())}${p(d.getUTCMinutes())}00Z`;
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

function inicio(e: Evento) {
  return new Date(`${e.data}T${e.hora || "09:00"}:00`);
}

/** Arquivo .ics com alarme: abre no calendário do celular e o próprio celular avisa. */
export function baixarICS(e: Evento, bebe: string) {
  const ini = inicio(e), fim = new Date(ini.getTime() + 60 * 60000);
  const rr = e.repetir && e.repetir !== "nao" ? `RRULE:FREQ=${{ diario: "DAILY", semanal: "WEEKLY", mensal: "MONTHLY" }[e.repetir]}\r\n` : "";
  const alarme = e.lembrete ? `BEGIN:VALARM\r\nACTION:DISPLAY\r\nDESCRIPTION:${esc(e.titulo)}\r\nTRIGGER:-PT${e.lembrete}M\r\nEND:VALARM\r\n` : "";
  const txt =
    "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Aconchego//PT-BR\r\nCALSCALE:GREGORIAN\r\nBEGIN:VEVENT\r\n" +
    `UID:${e.id}@aconchego\r\nDTSTAMP:${carimbo(new Date())}\r\nDTSTART:${carimbo(ini)}\r\nDTEND:${carimbo(fim)}\r\n` + rr +
    `SUMMARY:${esc(`${TIPOS_EVENTO[e.tipo].emoji} ${e.titulo} · ${bebe}`)}\r\n` +
    (e.local ? `LOCATION:${esc(e.local)}\r\n` : "") +
    (e.notas ? `DESCRIPTION:${esc(e.notas)}\r\n` : "") +
    alarme + "END:VEVENT\r\nEND:VCALENDAR\r\n";
  const url = URL.createObjectURL(new Blob([txt], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url; a.download = `${e.titulo.replace(/[^\p{L}\p{N} _-]/gu, "") || "lembrete"}.ics`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/** Link do Google Agenda já preenchido. */
export function linkGoogle(e: Evento, bebe: string) {
  const ini = inicio(e), fim = new Date(ini.getTime() + 60 * 60000);
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: `${TIPOS_EVENTO[e.tipo].emoji} ${e.titulo} · ${bebe}`,
    dates: `${carimbo(ini)}/${carimbo(fim)}`,
    details: e.notas ?? "",
    location: e.local ?? "",
  });
  if (e.repetir && e.repetir !== "nao") q.set("recur", `RRULE:FREQ=${{ diario: "DAILY", semanal: "WEEKLY", mensal: "MONTHLY" }[e.repetir]}`);
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}
