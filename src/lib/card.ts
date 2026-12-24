/** Cards bonitos (1080x1350, formato do feed do Instagram) para marcos e mesversários. */
import { get } from "idb-keyval";
import { urlEmoji } from "./emoji";

export type DadosCard = {
  fotoId?: string;           // chave da foto no aparelho (sem o prefixo foto:)
  emoji: string;
  kicker: string;            // ex.: PRIMEIRO SORRISO
  titulo: string;            // ex.: Theo sorriu pela primeira vez
  sub: string;               // ex.: aos 2 meses · 14 de março de 2026
  nota?: string;
  grande?: { n: string; rot: string }; // mesversário: "6" "meses"
  extras?: string[];         // linhas pequenas (peso, conquistas)
};

const W = 1080, H = 1350;
const SERIF = '"Fraunces Variable", Georgia, serif', SANS = 'Nunito, "Helvetica Neue", Arial, sans-serif';

function arred(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function quebra(c: CanvasRenderingContext2D, txt: string, max: number, linhas: number) {
  const pal = txt.split(" "), out: string[] = []; let l = "";
  for (const p of pal) { const t = l ? l + " " + p : p; if (c.measureText(t).width > max && l) { out.push(l); l = p; } else l = t; }
  if (l) out.push(l);
  if (out.length > linhas) { out.length = linhas; out[linhas - 1] = out[linhas - 1].replace(/\s*\S*$/, "") + "…"; }
  return out;
}
const imagem = (src: string) => new Promise<HTMLImageElement>((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = src; });

export async function desenharCard(d: DadosCard): Promise<Blob> {
  await Promise.all([document.fonts.load(`600 80px ${SERIF}`), document.fonts.load(`italic 400 40px ${SERIF}`), document.fonts.load(`800 30px ${SANS}`), document.fonts.load(`400 30px ${SANS}`)]).catch(() => {});
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const c = cv.getContext("2d")!;
  // fundo
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#fff8f3"); g.addColorStop(1, "#fbe9ee");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // estrelinhas
  c.fillStyle = "#f4b6c0";
  for (const [x, y, r] of [[90, 1000, 7], [990, 1060, 9], [1010, 980, 5], [70, 1240, 5]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }

  // foto
  const fx = 60, fy = 60, fw = 960, fh = d.grande ? 900 : 860;
  c.save(); arred(c, fx, fy, fw, fh, 56); c.clip();
  let temFoto = false;
  if (d.fotoId) {
    const b = await get(`foto:${d.fotoId}`);
    if (b instanceof Blob) {
      const u = URL.createObjectURL(b);
      try {
        const im = await imagem(u);
        const s = Math.max(fw / im.width, fh / im.height), iw = im.width * s, ih = im.height * s;
        c.drawImage(im, fx + (fw - iw) / 2, fy + (fh - ih) / 2, iw, ih); temFoto = true;
      } finally { URL.revokeObjectURL(u); }
    }
  }
  if (!temFoto) {
    const gg = c.createLinearGradient(fx, fy, fx + fw, fy + fh); gg.addColorStop(0, "#fbe1e5"); gg.addColorStop(0.5, "#f1ecfc"); gg.addColorStop(1, "#e3f0f8");
    c.fillStyle = gg; c.fillRect(fx, fy, fw, fh);
    const u = urlEmoji(d.emoji);
    let ok = false;
    if (u) { try { const im = await imagem(u); c.drawImage(im, W / 2 - 170, fy + fh / 2 - 170, 340, 340); ok = true; } catch { /* usa texto */ } }
    if (!ok) { c.font = `300px ${SANS}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(d.emoji, W / 2, fy + fh / 2); }
  }
  if (d.grande) {
    const sombra = c.createLinearGradient(0, fy + fh - 380, 0, fy + fh); sombra.addColorStop(0, "rgba(40,20,35,0)"); sombra.addColorStop(1, "rgba(40,20,35,.6)");
    c.fillStyle = sombra; c.fillRect(fx, fy + fh - 380, fw, 380);
    c.fillStyle = "#fff"; c.textAlign = "left"; c.textBaseline = "alphabetic";
    c.font = `600 300px ${SERIF}`; c.fillText(d.grande.n, fx + 56, fy + fh - 70);
    const wn = c.measureText(d.grande.n).width;
    c.font = `italic 400 84px ${SERIF}`; c.fillText(d.grande.rot, fx + 56 + wn + 24, fy + fh - 80);
  }
  c.restore();

  // textos
  let y = fy + fh + 74;
  c.textAlign = "left"; c.textBaseline = "alphabetic";
  c.fillStyle = "#c96a7b"; c.font = `800 30px ${SANS}`;
  c.fillText(d.kicker.toUpperCase().split("").join(String.fromCharCode(8202)), 80, y);
  y += 72;
  c.fillStyle = "#4a3a44"; c.font = `600 ${d.grande ? 60 : 66}px ${SERIF}`;
  for (const l of quebra(c, d.titulo, 920, 2)) { c.fillText(l, 80, y); y += 74; }
  c.fillStyle = "#7d6a74"; c.font = `400 34px ${SANS}`; c.fillText(d.sub, 80, y - 14); y += 40;
  if (d.nota) { c.font = `italic 400 36px ${SERIF}`; c.fillStyle = "#4a3a44"; for (const l of quebra(c, `“${d.nota}”`, 920, 2)) { c.fillText(l, 80, y); y += 46; } }
  if (d.extras?.length) { c.font = `700 30px ${SANS}`; c.fillStyle = "#7d6a74"; c.fillText(d.extras.slice(0, 3).join("   ·   "), 80, y); }

  // marca discreta
  try { const logo = await imagem("/icone-192.png"); c.save(); arred(c, W - 80 - 44 - 190, H - 78, 44, 44, 12); c.clip(); c.drawImage(logo, W - 80 - 44 - 190, H - 78, 44, 44); c.restore(); } catch { /* sem logo */ }
  c.fillStyle = "#a8949e"; c.font = `700 28px ${SANS}`; c.textAlign = "right"; c.fillText("Aconchego", W - 80, H - 46);
  return await new Promise<Blob>((ok) => cv.toBlob((b) => ok(b!), "image/jpeg", 0.92));
}

export async function compartilharCard(b: Blob, nome: string) {
  const f = new File([b], `${nome.replace(/[^\p{L}\p{N} _-]/gu, "") || "aconchego"}.jpg`, { type: "image/jpeg" });
  if (navigator.canShare?.({ files: [f] })) {
    try { await navigator.share({ files: [f] }); return; } catch (e) { if ((e as Error).name === "AbortError") return; }
  }
  const u = URL.createObjectURL(f); const a = document.createElement("a"); a.href = u; a.download = f.name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}
