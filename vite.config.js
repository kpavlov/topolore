import { readFile, writeFile } from "node:fs/promises";
import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { format, getFileInfo, resolveConfig } from "prettier";

// `pnpm dev` only: a saved source file is rewritten in Prettier's format; one that does not parse yet is left alone.
const formatOnSave = {
  name: "format-on-save",
  apply: "serve",
  async handleHotUpdate({ file }) {
    if (!/\/(src|test)\//.test(file)) return;
    try {
      const info = await getFileInfo(file, { ignorePath: ".prettierignore", resolveConfig: true });
      if (info.ignored || !info.inferredParser) return;
      const text = await readFile(file, "utf8");
      const formatted = await format(text, { ...(await resolveConfig(file)), filepath: file });
      if (formatted !== text) await writeFile(file, formatted);
    } catch {}
  },
};

// `pnpm dev` only, never a build: a WebMCP runtime, and the script that lets a local relay (`make mcp`) see the page's tools.
const webmcpRelay = {
  name: "webmcp-relay",
  apply: "serve",
  transformIndexHtml: () =>
    ["@mcp-b/global@6.2.0/dist/index.iife.js", "@mcp-b/webmcp-local-relay@6.2.0/dist/browser/embed.js"].map((path) => ({
      tag: "script",
      attrs: { src: `https://cdn.jsdelivr.net/npm/${path}` },
      injectTo: "head",
    })),
};

export default defineConfig({ base: "./", plugins: [svelte(), webmcpRelay, formatOnSave], build: { chunkSizeWarningLimit: 3000 } });
