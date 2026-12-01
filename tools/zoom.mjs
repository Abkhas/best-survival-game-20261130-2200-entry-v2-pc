// zoom.mjs — crop and magnify a region of a rendered still for close inspection.
import puppeteer from "puppeteer-core";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const [src, x, y, w, h, zoom, out] = process.argv.slice(2);
const sx = Number(x), sy = Number(y), sw = Number(w), sh = Number(h), z = Number(zoom);
const target = out ?? join(ROOT, "screenshots", "zoom.png");

const html = `<!doctype html><meta charset="utf-8">
<style>
  html,body{margin:0;background:#000;overflow:hidden}
  canvas{display:block}
</style>
<canvas id="c" width="${sw * z}" height="${sh * z}"></canvas>
<script>
  const img = new Image();
  img.onload = () => {
    const ctx = document.getElementById('c').getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, ${sx}, ${sy}, ${sw}, ${sh}, 0, 0, ${sw * z}, ${sh * z});
    window.__done = true;
  };
  img.src = ${JSON.stringify(`file:///${join(ROOT, src).replace(/\\/g, "/")}`)};
</script>`;

writeFileSync(join(ROOT, "tools", "_zoom.html"), html);

const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: ["--no-sandbox", "--allow-file-access-from-files"],
  defaultViewport: { width: sw * z, height: sh * z, deviceScaleFactor: 1 },
});
const page = await browser.newPage();
await page.goto(`file:///${join(ROOT, "tools", "_zoom.html").replace(/\\/g, "/")}`, { waitUntil: "load" });
await page.waitForFunction("window.__done === true", { timeout: 15000 });
const buffer = await page.screenshot({ type: "png" });
writeFileSync(target, Buffer.from(buffer));
await browser.close();
console.log("wrote", target);
