import { StrictMode, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import "@fontsource-variable/fraunces/full.css";
import "@fontsource-variable/fraunces/full-italic.css";
import "@fontsource/nunito/400.css";
import "@fontsource/nunito/600.css";
import "@fontsource/nunito/700.css";
import "@fontsource/nunito/800.css";
import "./index.css";
import Landing from "./landing/Landing";
import { ToastProvider } from "./ui";

const AppMae = lazy(() => import("./app/AppMae"));
const Obrigado = lazy(() => import("./landing/Obrigado"));

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ToastProvider>
      <BrowserRouter>
        <Suspense fallback={<div className="min-h-dvh bg-fundo" />}>
          <Routes>
            <Route path="/app/*" element={<AppMae />} />
            <Route path="/obrigado" element={<Obrigado />} />
            <Route path="*" element={<Landing />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ToastProvider>
  </StrictMode>,
);
