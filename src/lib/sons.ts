/**
 * Sons para dormir gerados no próprio aparelho (sem download, funcionam offline).
 * Cada som é um trecho de 20 s que emenda sem corte e toca num <audio loop>,
 * que continua com a tela bloqueada na maioria dos celulares.
 */
export type TipoSom = "branco" | "rosa" | "marrom" | "shh" | "coracao" | "chuva";
export const SONS: { id: TipoSom; nome: string; emoji: string; desc: string }[] = [
  { id: "branco", nome: "Ruído branco", emoji: "🌬️", desc: "Ventilador, chiado suave" },
  { id: "rosa", nome: "Ruído rosa", emoji: "🌸", desc: "Mais macio, ótimo para sonecas" },
  { id: "marrom", nome: "Ruído grave", emoji: "🌊", desc: "Grave e profundo, como o mar" },
  { id: "shh", nome: "Shhh", emoji: "🤫", desc: "O shhh que acalma o choro" },
  { id: "coracao", nome: "Útero", emoji: "💗", desc: "Batimento do coração da mãe" },
  { id: "chuva", nome: "Chuva", emoji: "🌧️", desc: "Chuva fina na janela" },
];

const SR = 22050, SEG = 20, N = SR * SEG, X = SR; // 1 s de emenda

function rng(seed: number) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 * 2 - 1; };
}

function gerar(tipo: TipoSom): Float32Array {
  const r = rng(tipo.length * 7919 + 13);
  const total = N + X, out = new Float32Array(total);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, br = 0, lp = 0, hp = 0, prev = 0;
  const rosa = () => {
    const w = r();
    b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
    b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
    const p = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362; b6 = w * 0.115926; return p * 0.11;
  };
  const gotas: number[] = [];
  for (let i = 0; i < total; i++) {
    const t = i / SR;
    let v = 0;
    switch (tipo) {
      case "branco": lp += 0.55 * (r() - lp); v = lp * 0.5; break;
      case "rosa": v = rosa() * 0.9; break;
      case "marrom": br = (br + 0.02 * r()) / 1.02; v = br * 3.2; break;
      case "shh": {
        const p = rosa(); hp = 0.86 * (hp + p - prev); prev = p; // passa-alta: só o "sss"
        const onda = 0.55 + 0.45 * Math.pow(Math.sin(Math.PI * t * 0.5), 2); // 1 shhh a cada 2 s
        v = hp * 1.6 * onda; break;
      }
      case "coracao": {
        br = (br + 0.02 * r()) / 1.02;
        const ciclo = t % (60 / 72); // 72 bpm: 24 batidas exatas em 20 s
        const bate = (c: number) => (c >= 0 && c < 0.12 ? Math.sin(2 * Math.PI * 55 * c) * Math.exp(-c * 35) : 0);
        v = br * 2.2 + bate(ciclo) * 0.75 + bate(ciclo - 0.28) * 0.5; break;
      }
      case "chuva": {
        const p = rosa(); hp = 0.7 * (hp + p - prev); prev = p;
        if (r() > 0.9993) gotas.push(i);
        let g = 0;
        for (let k = gotas.length - 1; k >= 0 && i - gotas[k] < 600; k--) { const d = (i - gotas[k]) / SR; g += Math.sin(2 * Math.PI * 2400 * d) * Math.exp(-d * 90) * 0.12; }
        v = hp * 0.9 + p * 0.25 + g; break;
      }
    }
    out[i] = v;
  }
  // emenda: o último segundo se funde ao primeiro, sem estalo no loop
  const res = out.slice(0, N);
  for (let i = 0; i < X; i++) { const a = i / X; res[i] = res[i] * a + out[N + i] * (1 - a); }
  let pico = 0; for (let i = 0; i < N; i++) pico = Math.max(pico, Math.abs(res[i]));
  const g = 0.7 / (pico || 1); for (let i = 0; i < N; i++) res[i] *= g;
  return res;
}

function wav(s: Float32Array) {
  const buf = new ArrayBuffer(44 + s.length * 2), v = new DataView(buf);
  const w = (o: number, t: string) => { for (let i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); };
  w(0, "RIFF"); v.setUint32(4, 36 + s.length * 2, true); w(8, "WAVE"); w(12, "fmt "); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 2, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, s.length * 2, true);
  for (let i = 0; i < s.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s[i])) * 0x7fff, true);
  return new Blob([buf], { type: "audio/wav" });
}

const cache = new Map<TipoSom, string>();
const url = (t: TipoSom) => { if (!cache.has(t)) cache.set(t, URL.createObjectURL(wav(gerar(t)))); return cache.get(t)!; };

/* ---------- Tocador único, compartilhado pelo app ---------- */
export type EstadoSom = { tipo: TipoSom | null; tocando: boolean; fimEm: number | null };
let estado: EstadoSom = { tipo: null, tocando: false, fimEm: null };
let audio: HTMLAudioElement | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
const ouvintes = new Set<(e: EstadoSom) => void>();
const avisar = () => ouvintes.forEach((f) => f(estado));
export const ouvirSom = (f: (e: EstadoSom) => void) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; };
export const estadoSom = () => estado;

export async function tocar(tipo: TipoSom, minutos: number | null) {
  if (!audio) { audio = new Audio(); audio.loop = true; audio.setAttribute("playsinline", ""); }
  if (estado.tipo !== tipo || !audio.src) audio.src = url(tipo);
  await audio.play();
  if (timer) clearTimeout(timer);
  const fimEm = minutos ? Date.now() + minutos * 60000 : null;
  if (minutos) timer = setTimeout(parar, minutos * 60000);
  estado = { tipo, tocando: true, fimEm };
  const s = SONS.find((x) => x.id === tipo)!;
  if ("mediaSession" in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({ title: s.nome, artist: "Aconchego", artwork: [{ src: "/icone-512.png", sizes: "512x512", type: "image/png" }] });
    navigator.mediaSession.setActionHandler("pause", parar);
    navigator.mediaSession.setActionHandler("stop", parar);
  }
  avisar();
}

export function parar() {
  audio?.pause();
  if (timer) clearTimeout(timer);
  timer = null;
  estado = { ...estado, tocando: false, fimEm: null };
  avisar();
}

export const abrirSons = () => window.dispatchEvent(new CustomEvent("ac-sons"));
export const abrirLuz = () => window.dispatchEvent(new CustomEvent("ac-luz"));
