# AirPods giveaway backend

Supabase project `d2djob-giveaway` (ref `vrykkoqgkkliqihfvgrv`). Public Edge Functions (`verify_jwt = false`, CORS limited to d2djob.com and the preview Worker):

- `submit-email`: saves the email as a partial lead (`status = email_only`), returns a lead id.
- `send-code`: validates a US mobile number, stores consent text, saves the required experience answers (`profile` jsonb) when they are sent, and texts a 6-digit code through the Quo API from the Swyft Solutions number (+1 267-651-9760).
- `verify-code`: checks the code. Only then `status = entered` and the HighLevel tag `airpods-entered` is added. Phone verification is what completes the drawing entry.
- `save-profile`: token-gated write path for already-entered leads. The live form saves the profile with `send-code` instead. HighLevel tags like `d2djob-profile` and `d2djob-trade-fiber` are added when configured.

Tables: `giveaway_leads` (including `profile` jsonb, which may be saved before the phone is verified), `giveaway_otps`, `giveaway_hits` (rate limits). RLS is on, no policies, so only the service role reads them.

## Secrets (Edge Function secrets, never committed)

| Secret | Purpose |
| --- | --- |
| `QUO_API_KEY` | Quo (OpenPhone) API key. Required to text real numbers |
| `QUO_FROM` | optional sender override, default +12676519760 |
| `HL_TOKEN` | HighLevel Private Integration token (scope: contacts.write). Contacts and tags only, no texting |
| `HL_LOCATION_ID` | HighLevel sub-account for the contacts (D2D Job: CwrAMD3je8rv4yaBPX9z) |
| `SMS_PROVIDER` | optional: `quo` (default) or `twilio_verify` |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SID` | only for the Twilio Verify option |
| `MAX_SENDS_PER_DAY` | optional daily SMS cap, default 300 |
| `ALLOWED_ORIGINS` | optional extra comma-separated origins |

With none of these set, only the fictional 555-01xx test numbers work (code `000000`, flagged `is_test`, never texted, never in the drawing).

## Deploy

Supabase CLI: `supabase functions deploy submit-email send-code verify-code save-profile --no-verify-jwt --project-ref vrykkoqgkkliqihfvgrv`.
The shared helper lives in `functions/_shared/lib.ts`.

The per-IP caps are 30 email submits, 20 code sends, and 40 verifies per hour. A verified phone (including test 555-01xx numbers) can only be entered once.
