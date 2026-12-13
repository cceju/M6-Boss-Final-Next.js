import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Configuración basada en la guía oficial de Next.js 16
// (node_modules/next/dist/docs/app/guides/testing/vitest.md).
export default defineConfig({
  plugins: [react()],
  resolve: {
    // Alias @/* del tsconfig (Vite ya lo resuelve de forma nativa; el plugin vite-tsconfig-paths sobra).
    tsconfigPaths: true,
    // `server-only` lanza un error si se importa fuera de un Server Component.
    // En los tests importamos el código de servidor a propósito, así que lo anulamos.
    alias: { "server-only": new URL("./src/test/server-only-vacio.ts", import.meta.url).pathname },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    restoreMocks: true,
  },
});
