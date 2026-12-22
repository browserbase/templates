// Stagehand + Browserbase + Humanless: Email OTP and Magic-Link Sign-in - See README.md for full documentation

import "dotenv/config";
import { browserbase, Stagehand } from "@browserbasehq/stagehand";
import { Humanless } from "humanless";
import { z } from "zod/v4";

const HUMANLESS_BASE_URL = process.env.HUMANLESS_BASE_URL ?? "https://api.usehumanless.com";

// The app to sign in to. Default: the Humanless demo app, which emails a 6-digit code.
// Only point this at apps you own or are authorized to test.
const APP_URL = process.env.APP_URL ?? `${HUMANLESS_BASE_URL}/demo/acme`;

// Natural-language steps for the demo app. Change them to match your own sign-in form.
// %email% and %code% are Stagehand variables: the values are filled in locally and are not sent to the model.
const STEPS = {
  typeEmail: "type %email% into the email field",
  submitEmail: "click the 'Send verification code' button",
  typeCode: "type %code% into the verification code field",
  submitCode: "click the 'Verify email' button",
  readResult: "the heading and status message confirming the result",
};

// HUMANLESS_API_KEY if set, otherwise a free 1-hour sandbox key (it only receives mail from the demo app).
async function getHumanlessKey(): Promise<string> {
  if (process.env.HUMANLESS_API_KEY) return process.env.HUMANLESS_API_KEY;
  const res = await fetch(`${HUMANLESS_BASE_URL}/v1/sandbox/keys`, { method: "POST" });
  if (!res.ok) throw new Error(`Could not get a Humanless sandbox key: HTTP ${res.status}`);
  return ((await res.json()) as { key: string }).key;
}

async function main() {
  console.log("Starting Email OTP / Magic-Link Sign-in...");

  const humanless = new Humanless({ apiKey: await getHumanlessKey(), baseUrl: HUMANLESS_BASE_URL });

  // A fresh inbox for this run. It is deleted in `finally`.
  const identity = await humanless.createIdentity({ channels: ["email"], ttl_seconds: 900 });
  console.log(`Created inbox ${identity.email}`);

  let browser: Awaited<ReturnType<typeof browserbase.launch>> | undefined;
  let stagehand: Awaited<ReturnType<typeof Stagehand.create>> | undefined;
  try {
    browser = await browserbase.launch({
      apiKey: process.env.BROWSERBASE_API_KEY!,
    });
    stagehand = await Stagehand.create({
      browser,
      model: { modelName: "google/gemini-2.5-flash" },
      logging: { level: "error" },
    });

    const page = (await browser.context.pages())[0];

    console.log(`Navigating to ${APP_URL}...`);
    await page.goto(APP_URL, { waitUntil: "domcontentloaded" });

    console.log("Entering the email address...");
    await stagehand.act(STEPS.typeEmail, { variables: { email: identity.email! } });

    // Take the time just before the click that sends the email, so the wait also catches a fast email.
    const since = Date.now();
    await stagehand.act(STEPS.submitEmail);

    console.log("Waiting for the email...");
    const message = await humanless.waitForMessage({
      identityId: identity.identity_id,
      since,
      timeout: 90,
    });

    if (message.type === "magic_link" && message.url) {
      // Magic link: open it in the same browser session.
      console.log(`Magic link received from ${message.sender}, opening it...`);
      await page.goto(message.url, { waitUntil: "domcontentloaded" });
    } else if (message.code) {
      // One-time code: type it into the form.
      console.log(`Code received from ${message.sender}, entering it...`);
      await stagehand.act(STEPS.typeCode, { variables: { code: message.code } });
      await stagehand.act(STEPS.submitCode);
    } else {
      throw new Error(`The email had no code or link: ${message.raw_snippet.slice(0, 200)}`);
    }

    try {
      await page.waitForLoadState("networkidle", 15000);
    } catch {
      // Some apps never reach "networkidle"; carry on and read the page.
    }

    const { data } = await stagehand.extract(STEPS.readResult, z.object({ result: z.string() }));
    console.log("Result:", data.result);
  } finally {
    await stagehand?.close().catch((error) => console.warn("Stagehand cleanup warning:", error));
    await browser?.close().catch((error) => console.warn("Browser cleanup warning:", error));
    await humanless
      .deleteIdentity(identity.identity_id)
      .catch((error) => console.warn("Humanless cleanup warning:", error));
  }
}

main().catch((err) => {
  console.error("Error in email sign-in:", err);
  console.error("Common issues:");
  console.error("  - Check .env has BROWSERBASE_API_KEY");
  console.error(
    "  - A sandbox key only receives mail from the demo app; set HUMANLESS_API_KEY for your own app",
  );
  console.error("  - Adjust STEPS to match your app's form labels and buttons");
  process.exit(1);
});
