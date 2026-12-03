# AirPods giveaway backend

Supabase project `d2djob-giveaway` (ref `vrykkoqgkkliqihfvgrv`). Three public Edge Functions (`verify_jwt = false`, CORS limited to d2djob.com and the preview Worker):

- `submit-email`: saves the email as a partial lead (`status = email_only`), returns a lead id.
- `send-code`: validates a US mobile number, stores consent text, sends a 6-digit code.
- `verify-code`: checks the code. Only then `status = entered` and the HighLevel tag `airpods-entered` is added.

Tables: `giveaway_leads`, `giveaway_otps`, `giveaway_hits` (rate limits). RLS is on, no policies, so only the service role reads them.

## Secrets (Edge Function secrets, never committed)

| Secret | Purpose |
| --- | --- |
| `HL_TOKEN` | HighLevel Private Integration token (scopes: contacts.write, conversations/message.write) |
| `HL_LOCATION_ID` | HighLevel sub-account that owns the contacts and the texting number |
| `SMS_PROVIDER` | optional: `highlevel` or `twilio_verify` |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SID` | only for the Twilio Verify option |
| `MAX_SENDS_PER_DAY` | optional daily SMS cap, default 300 |
| `ALLOWED_ORIGINS` | optional extra comma-separated origins |

With none of these set, only the fictional 555-01xx test numbers work (code `000000`, flagged `is_test`, never texted, never in the drawing).

## Deploy

Supabase CLI: `supabase functions deploy submit-email send-code verify-code --no-verify-jwt --project-ref vrykkoqgkkliqihfvgrv`.
The shared helper lives in `functions/_shared/lib.ts`.
