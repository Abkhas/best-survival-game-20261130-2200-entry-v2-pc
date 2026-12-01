// debug.ts — open the game page and print every console message and page error.
import puppeteer from "puppeteer-core";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const browser = await puppeteer.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: [
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--allow-file-access-from-files",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
  defaultViewport: { width: 1280, height: 800, deviceScaleFactor: 1 },
});
const page = await browser.newPage();
page.on("console", (message) => console.log(`[${message.type()}]`, message.text()));
page.on("pageerror", (error) => console.log("[pageerror]", error.message, "\n", (error as Error).stack));
page.on("requestfailed", (request) => console.log("[requestfailed]", request.url(), request.failure()?.errorText));

const url = `file:///${join(ROOT, "game", "index.html").replace(/\\/g, "/")}?shot=cover`;
await page.goto(url, { waitUntil: "load", timeout: 30000 });
await new Promise((resolve) => setTimeout(resolve, 4000));
console.log(
  "state:",
  await page.evaluate(() => ({
    hasCanvas: !!document.querySelector("canvas"),
    ready: (window as unknown as { __BELLKEEPER?: unknown }).__BELLKEEPER ?? null,
    uiChildren: document.getElementById("ui")?.children.length ?? -1,
    bodyText: document.body.innerText.slice(0, 200),
  })),
);
await browser.close();
