// Runs after `vite build`: puts the page's full text into dist/index.html so it
// is readable without JavaScript. The browser then hydrates the same markup.
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

process.env.NODE_ENV = "production";
const root = fileURLToPath(new URL("../", import.meta.url));
const target = new URL("../dist/index.html", import.meta.url);
const placeholder = '<div id="root"></div>';
const vite = await createServer({
  root,
  mode: "production",
  appType: "custom",
  logLevel: "warn",
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, hmr: false, ws: false, watch: null },
});
try {
  const { render } = await vite.ssrLoadModule("/src/prerender.tsx");
  const markup = render();
  const html = await readFile(target, "utf8");
  if (html.split(placeholder).length !== 2)
    throw new Error("dist/index.html must contain one empty #root element");
  if (!markup.includes("<h1")) throw new Error("Pre-rendered page is empty");
  await writeFile(
    target,
    html.replace(placeholder, () => `<div id="root">${markup}</div>`),
  );
  console.log(`Pre-rendered dist/index.html (${markup.length} characters).`);
} finally {
  await vite.close();
}
