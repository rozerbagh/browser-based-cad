import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  // Read PORT from the .env in the project root. It is not exposed to the browser.
  const { PORT } = loadEnv(mode, "..", "PORT");
  const target = `http://127.0.0.1:${PORT || 3000}`;
  const proxy = { "/api": { target } };

  return {
    plugins: [react()],
    server: { port: 5173, proxy },
    preview: { port: 5173, proxy },
  };
});
