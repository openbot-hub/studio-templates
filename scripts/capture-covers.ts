import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { chromium } from "playwright-core";
import templates from "../templates.json" with { type: "json" };

const root = resolve(import.meta.dirname, "..");
const appsDir = join(root, "apps");
const coversDir = join(root, "covers");
const requestedSlugs = new Set(process.argv.slice(2));

const capturedApps = templates.filter(
  ({ slug }) => requestedSlugs.size === 0 || requestedSlugs.has(slug),
);

async function main(): Promise<void> {
  await mkdir(coversDir, { recursive: true });
  const browser = await chromium.launch({
    headless: true,
    args: ["--enable-webgl", "--ignore-gpu-blocklist", "--use-gl=angle"],
  });
  try {
    const context = await browser.newContext({
      deviceScaleFactor: 2,
      colorScheme: "dark",
    });
    const converterPage = await context.newPage();

    for (const app of capturedApps) {
      const htmlPath = join(appsDir, `${app.slug}.html`);
      const html = await readFile(htmlPath, "utf8");
      const page = await context.newPage();
      await page.setViewportSize({ width: app.captureWidth, height: app.captureHeight });
      await page.setContent(html, { waitUntil: "load" });
      await page.waitForTimeout(app.category === "games" ? 900 : 500);
      const pngBuffer = await page.screenshot({ type: "png" });
      await page.close();

      const webpBase64 = await converterPage.evaluate(async (pngBase64: string) => {
        const binary = atob(pngBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
        const bitmap = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
        try {
          const maxWidth = 960;
          const scale = Math.min(1, maxWidth / bitmap.width);
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(bitmap.width * scale));
          canvas.height = Math.max(1, Math.round(bitmap.height * scale));
          const ctx = canvas.getContext("2d");
          if (!ctx) throw new Error("Canvas context unavailable.");
          ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
          const blob = await new Promise<Blob | null>((resolveBlob) => canvas.toBlob(resolveBlob, "image/webp", 0.86));
          if (!blob) throw new Error("Failed to encode WebP.");
          const encoded = new Uint8Array(await blob.arrayBuffer());
          let out = "";
          const chunk = 0x8000;
          for (let offset = 0; offset < encoded.length; offset += chunk) {
            out += String.fromCharCode(...encoded.subarray(offset, offset + chunk));
          }
          return btoa(out);
        } finally {
          bitmap.close();
        }
      }, pngBuffer.toString("base64"));

      const webpBytes = Buffer.from(webpBase64, "base64");
      const coverPath = join(coversDir, `${app.slug}.webp`);
      await writeFile(coverPath, webpBytes);
      process.stdout.write(
        `Captured ${app.slug}.webp (${app.captureWidth}x${app.captureHeight}, ${(webpBytes.byteLength / 1024).toFixed(1)} KB)\n`,
      );
    }
    await converterPage.close();
    await context.close();
  } finally {
    await browser.close();
  }
}

await main();
