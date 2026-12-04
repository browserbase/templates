# Stagehand + Browserbase: Email OTP and Magic-Link Sign-in with Humanless

## AT A GLANCE

- Goal: Sign in or sign up on an app whose login sends an email, without a human copying the code from an inbox.
- Inbox: [Humanless](https://usehumanless.com) creates a disposable email address for the run and returns the parsed one-time code or magic link when the email arrives.
- One-time code: Stagehand types the code into the form with `act()`.
- Magic link: the script opens the link in the same Browserbase session.
- Privacy: the email address and the code go through Stagehand `variables`, so they are not sent to the model.
- Docs → https://docs.stagehand.dev/v4/basics/act

## GLOSSARY

- act: perform UI actions from a prompt (type, click, fill forms)
  Docs → https://docs.stagehand.dev/v4/basics/act
- extract: extract structured data from web pages using natural language instructions
  Docs → https://docs.stagehand.dev/v4/basics/extract
- variables: `%name%` placeholders in an `act()` instruction, filled in locally with the values you pass
- Humanless identity: a disposable inbox (`createIdentity`). `waitForMessage` long-polls until the next email arrives and returns its parsed `code` or `url`.
  Docs → https://usehumanless.com/docs

## QUICKSTART

1. cd typescript/humanless-email-login
2. pnpm install
3. cp .env.example .env
4. Add your Browserbase API key to .env (BROWSERBASE_API_KEY)
5. pnpm start

With no `HUMANLESS_API_KEY`, the script gets a free 1-hour Humanless sandbox key and signs up on the Humanless demo app (`https://api.usehumanless.com/demo/acme`), which emails a 6-digit code. Sandbox keys only receive mail from that demo app.

## USE IT WITH YOUR OWN APP

1. Set `HUMANLESS_API_KEY` (from https://api.usehumanless.com/app) and `APP_URL` to your app's sign-in page.
2. Edit `STEPS` in `index.ts` to match your form's labels and buttons.
3. Run `pnpm start`. If the email has a magic link, the script opens it; if it has a code, the script types it.

Only use this with apps you own or are authorized to test. Do not use it to create accounts in bulk, to make fake accounts, or to get around someone else's verification.

## EXPECTED OUTPUT

- Creates a Humanless inbox and prints its address
- Initializes Stagehand with Browserbase and opens the sign-in page
- Types the email address and submits the form
- Waits for the email (up to 90 seconds) and prints whether it held a code or a magic link
- Types the code and submits it, or opens the magic link
- Extracts and prints the result (on the demo app: "Turn on two-factor authentication - Email verified.")
- Closes the session and deletes the inbox

## COMMON PITFALLS

- Missing credentials: verify .env contains BROWSERBASE_API_KEY
- No email arrives with a sandbox key: sandbox inboxes only receive mail from the demo app; set HUMANLESS_API_KEY for your own app
- Wrong field or button: edit `STEPS` to use your app's labels
- Find more information on your Browserbase dashboard -> https://www.browserbase.com/sign-in

## USE CASES

• End-to-end tests of email sign-up and passwordless login on staging
• Monitoring that your login emails still arrive and their codes or links still work
• Agents that need to sign in to your own internal tools that use email codes

## NEXT STEPS

• Two-factor authentication: see the mfa-handling template for TOTP codes
• Reuse the session: save the signed-in state with Browserbase Contexts (see the context template)

## HELPFUL RESOURCES

- Stagehand Docs: https://docs.stagehand.dev/v4/first-steps/introduction
- Browserbase: https://www.browserbase.com
- Humanless Docs: https://usehumanless.com/docs
