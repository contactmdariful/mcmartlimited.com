// MC Mart's public pages (landing pages, checkout, order tracking) as their own build, with their own
// design tokens, written next to the admin app in ../dist (mc.html + mc-assets/).
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import { fileURLToPath } from "node:url";
import tailwindcss from "tailwindcss";
import autoprefixer from "autoprefixer";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  root: here("."),
  base: "/",
  plugins: [react()],
  css: { postcss: { plugins: [tailwindcss({ config: here("./tailwind.config.ts") }), autoprefixer()] } },
  resolve: { alias: { "@": here("./src") } },
  build: {
    outDir: here("../dist"),
    emptyOutDir: false,
    assetsDir: "mc-assets",
    target: "es2020",
    sourcemap: false,
    rollupOptions: {
      input: here("./mc.html"),
      output: {
        manualChunks(id: string) {
          if (id.includes("commonjsHelpers")) return "react-vendor";
          if (!id.includes("node_modules")) return undefined;
          const pkg = id.split("node_modules/").pop() || "";
          if (/^(react|react-dom|scheduler)\//.test(pkg)) return "react-vendor";
          if (/^(react-router|react-router-dom|@remix-run\/router)\//.test(pkg)) return "router";
          if (pkg.startsWith("@tanstack/")) return "query";
          if (/^(clsx|tailwind-merge|class-variance-authority)\//.test(pkg)) return "ui-utils";
          if (pkg.startsWith("@supabase/")) return "supabase";
          if (pkg.startsWith("lucide-react/")) return "icons";
          return undefined;
        },
      },
    },
  },
});
