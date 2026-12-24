import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: false,
      includeAssets: ["icone-192.png", "icone-512.png", "favicon-64.png", "apple-touch-icon.png"],
      manifest: {
        name: "Aconchego — o app da mamãe",
        short_name: "Aconchego",
        description: "Rotina de sono, diário e fases do bebê.",
        lang: "pt-BR",
        start_url: "/app",
        scope: "/",
        display: "standalone",
        orientation: "portrait",
        background_color: "#f5f2ff",
        theme_color: "#f5f2ff",
        icons: [
          { src: "/icone-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icone-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
        ],
      },
      workbox: {
        navigateFallback: "/index.html",
        cleanupOutdatedCaches: true,
        skipWaiting: true,
        clientsClaim: true,
        globPatterns: ["**/*.{js,mjs,css,html,png,woff2,webp}"],
      },
    }),
  ],
});
