import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Vite builds the QR ordering system only: the guest menu (/menu) and the
  // staff screen (/admin). Separate entries, so a guest at a table does not
  // load the admin code. The website itself is built by site/build.mjs, which
  // runs next and writes into the same dist/ (see site/README.md).
  build: {
    rollupOptions: {
      input: {
        menu: "menu/index.html",
        admin: "admin/index.html",
      },
    },
  },
  server: {
    host: true,
    port: 5173,
    // The ordering pages talk to /api/qr/*.php, which the dev server can't
    // execute. Run PHP alongside it:  php -S 127.0.0.1:8088 -t public
    // Without it, /api simply 502s in dev; the built site is served by
    // Apache, which runs the files itself.
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8088",
        changeOrigin: true,
      },
    },
  },
});
