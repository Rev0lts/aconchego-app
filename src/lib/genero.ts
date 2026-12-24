/**
 * O app é escrito no masculino genérico ("ele", "o bebê"). Quando a mãe diz que é menina,
 * os textos que falam do bebê passam para o feminino. A troca vale só para palavras que, no app,
 * sempre se referem ao bebê. Texto digitado pela mãe (anotações, nomes) fica como está:
 * qualquer elemento com o atributo data-texto-livre é ignorado.
 */
export type Sexo = "menina" | "menino";

const PALAVRAS: [string, string][] = [
  ["o bebê", "a bebê"], ["do bebê", "da bebê"], ["ao bebê", "à bebê"], ["no bebê", "na bebê"], ["pelo bebê", "pela bebê"],
  ["seu bebê", "sua bebê"], ["um bebê", "uma bebê"], ["esse bebê", "essa bebê"], ["este bebê", "esta bebê"],
  ["seu filho", "sua filha"], ["o seu filho", "a sua filha"],
  ["ele", "ela"], ["dele", "dela"], ["nele", "nela"], ["pra ele", "pra ela"],
  ["sozinho", "sozinha"], ["acordado", "acordada"], ["acordadinho", "acordadinha"], ["cansado", "cansada"],
  ["cansadinho", "cansadinha"], ["deitado", "deitada"], ["agitado", "agitada"], ["alimentado", "alimentada"], ["vacinado", "vacinada"],
  ["enrolado", "enrolada"], ["embrulhado", "embrulhada"], ["agasalhado", "agasalhada"], ["acostumado", "acostumada"],
  ["irritado", "irritada"], ["sonolentinho", "sonolentinha"], ["quietinho", "quietinha"], ["bem-vindo", "bem-vinda"],
  ["Bem-vindo", "Bem-vinda"],
];
// "pegue-o", "acalme-o", "deixe-o"…: pronome oblíquo masculino colado ao verbo
const ENCLITICO = /\b([A-Za-zÀ-ú]+[aeiou])-o\b/g;

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const mapa = new Map<string, string>();
for (const [m, f] of PALAVRAS) {
  mapa.set(m, f);
  mapa.set(m[0].toUpperCase() + m.slice(1), f[0].toUpperCase() + f.slice(1));
  mapa.set(m.toUpperCase(), f.toUpperCase());
}
const RX = new RegExp(`(?<![\\wÀ-ú-])(${[...mapa.keys()].sort((a, b) => b.length - a.length).map(esc).join("|")})(?![\\wÀ-ú-])`, "g");

// expressões em que a palavra não fala do bebê e fica como está
const PROTEGER = /\b(tempo acordado|janelas? acordado)\b/gi;

export function noFeminino(t: string) {
  const guardados: string[] = [];
  const s = t.replace(PROTEGER, (m) => { guardados.push(m); return `\u0000${guardados.length - 1}\u0000`; });
  return s.replace(RX, (m) => mapa.get(m) ?? m).replace(ENCLITICO, "$1-a").replace(/\u0000(\d+)\u0000/g, (_, i) => guardados[+i]);
}

/** Troca os textos na tela enquanto o app estiver aberto. Devolve a função que desliga. */
export function vigiarGenero(sexo: Sexo | undefined) {
  if (sexo !== "menina" || typeof MutationObserver === "undefined") return () => {};
  const pular = (n: Node) => {
    const el = n.parentElement;
    return !el || !!el.closest("[data-texto-livre], input, textarea, script, style, [contenteditable='true']");
  };
  const trocar = (n: Node) => {
    if (n.nodeType === Node.TEXT_NODE) {
      if (pular(n)) return;
      const v = n.nodeValue ?? "";
      const novo = noFeminino(v);
      if (novo !== v) n.nodeValue = novo;
      return;
    }
    if (n.nodeType === Node.ELEMENT_NODE) {
      const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
      for (let t = w.nextNode(); t; t = w.nextNode()) trocar(t);
    }
  };
  trocar(document.body);
  const obs = new MutationObserver((lista) => {
    for (const m of lista) {
      if (m.type === "characterData") trocar(m.target);
      else m.addedNodes.forEach(trocar);
    }
  });
  obs.observe(document.body, { subtree: true, childList: true, characterData: true });
  return () => obs.disconnect();
}
