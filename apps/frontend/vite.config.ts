import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";
import vue from "@vitejs/plugin-vue";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "VITE_");
  return {
    plugins: [vue(), tailwindcss()],
    server: {
      allowedHosts: ["dev-ct-coffee.prismatix.news"],
      ...(env.VITE_DEV_EXTERNAL === "true"
        ? {
            hmr: {
              protocol: "wss",
              host: "dev-ct-coffee.prismatix.news",
              clientPort: 443,
            },
          }
        : {}),
      proxy: {
        "/api": env.VITE_API_PROXY || "http://127.0.0.1:8086",
      },
    },
    test: {
      environment: "jsdom",
      clearMocks: true,
    },
  };
});
