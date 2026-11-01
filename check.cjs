const puppeteer = require("puppeteer-core");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const browser = await puppeteer.launch({
    executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: "new",
    args: [
      "--no-sandbox",
      "--disable-gpu",
      "--user-data-dir=C:/Users/Deane/AppData/Local/Temp/opencode/pw27",
    ],
  });
  const page = await browser.newPage();
  page.on("dialog", (d) => d.accept().catch(() => {}));
  await page.setViewport({ width: 1500, height: 950 });
  // Schritt 1: einmal einloggen, damit die Session im Profil gespeichert ist
  await page.goto("https://tapassio.pantek.ch/tc/ScoringModel/", {
    waitUntil: "networkidle2",
    timeout: 60000,
  });
  await sleep(2500);
  const btns = await page.$$("button");
  for (const b of btns) {
    const t = await b.evaluate((el) => el.innerText);
    if (/Sign in with DocPouch/i.test(t)) {
      await b.click();
      break;
    }
  }
  await sleep(6000);
  const inputs = await page.$$("input");
  if (inputs.length >= 2) {
    await inputs[0].click({ clickCount: 3 });
    await inputs[0].type("admin");
    await inputs[1].click({ clickCount: 3 });
    await inputs[1].type("adminSecret");
  }
  const sub = await page.$("button[type=submit], input[type=submit]");
  if (sub) await sub.click();
  await sleep(9000);
  // Schritt 2: NEUE Seite öffnen (Session bleibt), direkt zur Scoring-Ansicht
  const page2 = await browser.newPage();
  page2.on("dialog", (d) => d.accept().catch(() => {}));
  await page2.goto(
    "https://tapassio.pantek.ch/tc/ScoringModel/#/scoring?case=twsndmaOHG4h2ekO&instance=7",
    { waitUntil: "networkidle2", timeout: 60000 },
  );
  await sleep(15000);
  const info = await page2.evaluate(() => ({
    debug: window.__scoringState || "NO HOOK",
    logout: document.body.innerText.includes("Logout"),
    trustLed: document.body.innerText.includes("Trust-led premium marketing"),
    alts: (document.body.innerText.match(/(\d+) Alternatives/) || ["?"])[0],
  }));
  console.log(JSON.stringify(info, null, 2));
  await browser.close();
  process.exit(0);
})().catch((e) => {
  console.error("FATAL", e);
  process.exit(1);
});
