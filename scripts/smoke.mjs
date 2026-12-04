import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const PORT = 4173;
const URL = `http://localhost:${PORT}/`;
const OUT = "screenshots";
const ROSTER = [
  "Garcia, Maria",
  "Gomez, Mario",
  "Lee, Ann",
  "Lee, Marcus",
  "Ñúñez, José",
  "O'Brien, Mary-Kate",
  "Smith, Sam",
  "Jones, Samantha",
  "Park, Leeann",
  "Hill, Gabe",
].join("\n");

const fail = (message) => {
  throw new Error(`smoke: ${message}`);
};

const server = spawn(
  "npx",
  ["vite", "preview", "--port", String(PORT), "--strictPort"],
  {
    stdio: "ignore",
  },
);

const waitForServer = async () => {
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(URL)).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  fail("preview server did not start");
};

const browser = await chromium.launch();
try {
  await waitForServer();
  await mkdir(OUT, { recursive: true });
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });
  await page.goto(URL);

  await page.fill("#class-name", "ENG 101 · MWF 9am");
  await page.fill("#class-roster", ROSTER);
  await page.click("#class-form button[type=submit]");

  for (const query of ["mar ga", "jose", "kate", "lee m", "smi", "ga", "sam"]) {
    await page.fill("#q", query);
    await page.press("#q", "Enter");
  }
  await page.fill("#q", "le");
  await page.press("#q", "2");

  const count = await page.textContent("#count");
  if (count !== "8 / 10") fail(`expected 8 / 10, got ${count}`);

  await page.fill("#q", "mar");
  await page.screenshot({ path: `${OUT}/roll-desktop.png`, fullPage: true });

  await page.keyboard.press("Escape");
  await page.keyboard.press("Control+z");
  if ((await page.textContent("#count")) !== "7 / 10")
    fail("undo did not remove last mark");

  await page.click("#finish");
  const absent = await page.locator("#absent-list li").allTextContents();
  const expected = ["Mario Gomez", "Ann Lee", "Leeann Park"];
  if (JSON.stringify(absent) !== JSON.stringify(expected)) {
    fail(`absent list was ${absent.join(", ")}`);
  }
  await page.screenshot({ path: `${OUT}/absent-desktop.png`, fullPage: true });

  await page.reload();
  if ((await page.textContent("#count")) !== "7 / 10")
    fail("marks lost on reload");

  await page.setViewportSize({ width: 390, height: 844 });
  await page.fill("#q", "le");
  await page.screenshot({ path: `${OUT}/roll-mobile.png`, fullPage: true });

  console.log(`smoke: ok, absent = ${absent.join(", ")}`);
} finally {
  await browser.close();
  server.kill();
}
