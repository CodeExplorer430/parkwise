import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const backendTarget = env.VITE_BACKEND_URL || "http://127.0.0.1:8000";

  return {
    server: {
      host: "127.0.0.1",
      port: 5173,
      proxy: {
        "/api": {
          target: backendTarget,
          changeOrigin: true,
        },
      },
    },
    plugins: [tailwindcss(), react()],
    build: {
      chunkSizeWarningLimit: 600,
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: "charts-vendor", test: /node_modules\/(recharts|d3-)/ },
              { name: "scanner-vendor", test: /node_modules\/(qrcode|jsqr|cmdk)/ },
              { name: "ui-vendor", test: /node_modules\/(@radix-ui|lucide-react)/ },
              { name: "react-vendor", test: /node_modules\/(react|react-dom|react-router|@tanstack\/react-query)/ },
            ],
          },
        },
      },
    },
    resolve: {
      alias: {
        "@": path.resolve(import.meta.dirname, "./src"),
      },
    },
  };
});
