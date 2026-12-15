// Smoke check: opens a deployed tool in an existing Chrome profile and reports
// its UI state. All environment-specific values come from env vars – no
// credentials, profile paths or browser paths are committed (I1).
//
//   CHROME_PATH           optional path to chrome.exe
//   CHECK_USER_DATA_DIR   optional Chrome profile directory (keeps an OIDC session)
//   CHECK_LOGIN_URL       optional login page URL (only used when credentials are set)
//   CHECK_TARGET_URL      page to inspect (required)
//   CHECK_USERNAME        optional login username
//   CHECK_PASSWORD        optional login password
const puppeteer = require("puppeteer-core");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CHROME_PATH = process.env.CHROME_PATH || "";
const USER_DATA_DIR = process.env.CHECK_USER_DATA_DIR || "";
const LOGIN_URL = process.env.CHECK_LOGIN_URL || "";
const TARGET_URL = process.env.CHECK_TARGET_URL || "";
const USERNAME = process.env.CHECK_USERNAME || "";
const PASSWORD = process.env.CHECK_PASSWORD || "";

(async () => {
  if (!TARGET_URL) {
    console.error("CHECK_TARGET_URL is required.");
    process.exit(1);
  }
  const args = ["--no-sandbox", "--disable-gpu"];
  if (USER_DATA_DIR) args.push(`--user-data-dir=${USER_DATA_DIR}`);
  const browser = await puppeteer.launch({
    ...(CHROME_PATH ? { executablePath: CHROME_PATH } : {}),
    headless: "new",
    args,
  });
  const page = await browser.newPage();
  page.on("dialog", (d) => d.accept().catch(() => {}));
  await page.setViewport({ width: 1500, height: 950 });

  // Optional: sign in only when credentials were supplied via the environment.
  if (LOGIN_URL && USERNAME && PASSWORD) {
    await page.goto(LOGIN_URL, { waitUntil: "networkidle2", timeout: 60000 });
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
      await inputs[0].type(USERNAME);
      await inputs[1].click({ clickCount: 3 });
      await inputs[1].type(PASSWORD);
    }
    const sub = await page.$("button[type=submit], input[type=submit]");
    if (sub) await sub.click();
    await sleep(9000);
  }

  const page2 = await browser.newPage();
  page2.on("dialog", (d) => d.accept().catch(() => {}));
  await page2.goto(TARGET_URL, { waitUntil: "networkidle2", timeout: 60000 });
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
