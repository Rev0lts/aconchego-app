import { Component, StrictMode, lazy, Suspense, type ReactNode } from "react";
import { registerSW } from "virtual:pwa-register";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import "@fontsource-variable/fraunces/full.css";
import "@fontsource-variable/fraunces/full-italic.css";
import "@fontsource/nunito/400.css";
import "@fontsource/nunito/600.css";
import "@fontsource/nunito/700.css";
import "@fontsource/nunito/800.css";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource-variable/instrument-sans";
import "./index.css";
import Landing from "./landing/Landing";
import { ToastProvider } from "./ui";

// Atualiza o app sozinho quando sai uma versão nova (recarrega a página uma vez).
registerSW({ immediate: true });
// Remove o service worker da primeira versão do app (escopo /app/), que podia servir telas antigas.
navigator.serviceWorker?.getRegistrations().then((rs) => rs.filter((r) => r.scope.endsWith("/app/")).forEach((r) => r.unregister()));

/** Se algo quebrar, tenta recarregar uma vez com a versão nova; se repetir, mostra uma tela amigável. */
class Protecao extends Component<{ children: ReactNode }, { erro: boolean }> {
  state = { erro: false };
  static getDerivedStateFromError() { return { erro: true }; }
  componentDidCatch() {
    const k = "ac_recarregou";
    if (!sessionStorage.getItem(k)) {
      sessionStorage.setItem(k, "1");
      navigator.serviceWorker?.getRegistrations().then((rs) => Promise.all(rs.map((r) => r.update()))).finally(() => location.reload());
    }
  }
  render() {
    if (!this.state.erro) return this.props.children;
    return (
      <div className="grid min-h-dvh place-items-center bg-fundo p-8 text-center">
        <div>
          <img src="/icon-192.png" alt="" className="mx-auto h-20 w-20 rounded-[30%]" />
          <h1 className="mt-4 text-2xl font-semibold">Atualizando o Aconchego…</h1>
          <p className="mt-2 text-ink-soft">Se a tela não mudar em alguns segundos, toque no botão abaixo.</p>
          <button className="mt-6 rounded-full bg-btn px-6 py-3 font-extrabold text-btn-ink" onClick={() => { sessionStorage.removeItem("ac_recarregou"); location.reload(); }}>Recarregar</button>
        </div>
      </div>
    );
  }
}

const AppMae = lazy(() => import("./app/AppMae"));
const Obrigado = lazy(() => import("./landing/Obrigado"));

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Protecao>
    <ToastProvider>
      <BrowserRouter>
        <Suspense fallback={<div className="min-h-dvh bg-fundo" />}>
          <Routes>
            <Route path="/app/*" element={<AppMae />} />
            <Route path="/obrigado" element={<Obrigado />} />
            <Route path="/sono" element={<Landing angulo="sono" />} />
            <Route path="/gestante" element={<Landing angulo="gestante" />} />
            <Route path="/rotina" element={<Landing angulo="rotina" />} />
            <Route path="*" element={<Landing />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ToastProvider>
    </Protecao>
  </StrictMode>,
);
