import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // The linked site-kit (temporary override) has its own react; use one copy.
    dedupe: ["react", "react-dom"],
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // `server-only` throws outside a React Server environment. Tests run in plain Node.
      "server-only": fileURLToPath(new URL("./test/server-only-stub.ts", import.meta.url)),
    },
  },
  test: {
    include: ["test/**/*.test.{ts,tsx}"],
    // An installed site-kit and sdk would be loaded by Node as they are, where `server-only` throws
    // and `next/...` has no extension. Inline them so Vite resolves their imports.
    server: { deps: { inline: ["@laudrohq/site-kit", "@laudrohq/sdk"] } },
  },
});
