import { useCallback, useEffect, useState } from "react";

export const ls = {
  get<T>(k: string, d: T): T {
    try {
      const v = localStorage.getItem(k);
      return v === null ? d : (JSON.parse(v) as T);
    } catch {
      return d;
    }
  },
  set(k: string, v: unknown) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
      window.dispatchEvent(new CustomEvent("ac-store", { detail: k }));
    } catch {
      /* armazenamento indisponível */
    }
  },
  del(k: string) {
    try {
      localStorage.removeItem(k);
      window.dispatchEvent(new CustomEvent("ac-store", { detail: k }));
    } catch {
      /* nada */
    }
  },
};

/** Estado salvo no aparelho e sincronizado entre telas. */
export function useLocal<T>(k: string, d: T): [T, (v: T | ((p: T) => T)) => void] {
  const [v, setV] = useState<T>(() => ls.get(k, d));
  useEffect(() => {
    const h = (e: Event) => {
      if ((e as CustomEvent).detail === k) setV(ls.get(k, d));
    };
    window.addEventListener("ac-store", h);
    return () => window.removeEventListener("ac-store", h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [k]);
  const set = useCallback(
    (nv: T | ((p: T) => T)) => {
      const atual = ls.get(k, d);
      const final = typeof nv === "function" ? (nv as (p: T) => T)(atual) : nv;
      ls.set(k, final);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [k],
  );
  return [v, set];
}

/** Força re-render periódico (relógios, timers). */
export function useAgora(ms = 30000) {
  const [t, setT] = useState(Date.now());
  useEffect(() => {
    const i = setInterval(() => setT(Date.now()), ms);
    return () => clearInterval(i);
  }, [ms]);
  return t;
}

export const pad = (n: number) => String(n).padStart(2, "0");
export const hhmm = (t: number) => {
  const d = new Date(t);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
export const dur = (min: number) => {
  min = Math.max(0, Math.round(min));
  const h = Math.floor(min / 60), m = min % 60;
  return h ? `${h}h${m ? pad(m) : ""}` : `${m} min`;
};
export const hojeISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
