# AirPods giveaway backend

Supabase project `d2djob-giveaway` (ref `vrykkoqgkkliqihfvgrv`). Public Edge Functions (`verify_jwt = false`, CORS limited to d2djob.com and the preview Worker):

- `submit-email`: sends the lead to HighLevel first (see below), then saves the email as a partial lead (`status = email_only`) and returns a lead id. A HighLevel outage never fails the form; the error is stored in `hl_error` and the sync is retried the next time the same email is submitted.
- `send-code`: validates a US mobile number, stores consent text, and texts a 6-digit code through the Quo API from the Swyft Solutions number (+1 267-651-9760). If experience answers are included (previous form), they are saved too.
- `verify-code`: checks the code. Only then `status = entered` and the HighLevel tag `airpods-entered` is added. Phone verification is what completes the drawing entry. Returns a short-lived `profile_token` for the required experience step.
- `save-profile`: saves required trade/role/tenure answers and a 5-digit US ZIP (`profile.zip`, plus `profile.state` when it can be derived). Requires the `profile_token` from verify-code. HighLevel tags like `d2djob-profile` and `d2djob-trade-fiber` are added when configured.

- `hl-recruit-sync`: server-to-server only (`verify_jwt = false`, auth via the `x-sync-secret` header). Pulls recruit leads from HighLevel into the D2D database. See below.

Tables: `giveaway_leads` (including `profile` jsonb after the experience step, or earlier if sent with the phone), `giveaway_otps`, `giveaway_hits` (rate limits). RLS is on, no policies, so only the service role reads them.

## Recruit lead flow: HighLevel first

```
d2djob.com form
  -> submit-email
     -> HighLevel (Swyft Marketing): contact upsert + tags (d2djob-newsletter, d2djob-airpods-form)
        + opportunity in pipeline "D2D Job Recruits" at stage "New Lead" (only if the contact has none there)
     -> giveaway_leads row (hl_contact_id / hl_synced_at, or hl_error)
  -> hl-recruit-sync (poll on a schedule, or HighLevel workflow Custom Webhook)
     -> public.ingest_lead(jsonb)  (source "highlevel", external_id = HL contact id)
     -> candidates
```

- HighLevel is never used to message a lead from this code: no conversations/messages endpoints, no workflow enrollment, no campaigns. Only contacts, tags and opportunities.
- An existing opportunity in the recruit pipeline is never modified or moved; only a missing one is created at "New Lead".
- `send-code`, `verify-code` and `save-profile` keep adding their tags (and ensure the opportunity exists). Test leads (555-01xx, `is_test`) are never sent to HighLevel.
- Defaults: location `GNY9W5yNZANtBWiDN4fW` (Swyft Marketing), pipeline `NWHoUPyjyiF90WE83dC2`, New Lead stage `2ba18f97-b566-4c3f-807f-117e0dd415cc`.

### hl-recruit-sync

Every call is `POST` with header `x-sync-secret: <HL_SYNC_SECRET>` (constant-time compared, else 401).

- Webhook mode (body has no `action`): point a HighLevel workflow "Custom Webhook" action at the function. Accepted fields: `contact_id` (or `id` / `contactId`), `first_name`, `last_name`, `full_name`, `email`, `phone`, `city`, `state`, `postal_code`, `tags` (array or comma string), `source`, plus optional attribution (`utmCampaign`, `campaign`, `utmCampaignId`, `utmAdId`, `adSource`, `mediumId`, `utmSource`...). Returns `{ok:true, candidate_id}`; 400 without a contact id or without both email and phone.
- Poll mode: `{"action":"poll","since_minutes":1440,"backfill":false}`. Pages through `GET /opportunities/search` for the recruit pipeline (100 per page, max 10 pages), skips opportunities not updated within `since_minutes` (unless `backfill: true`) and contacts with neither email nor phone, and calls `ingest_lead` for the rest. Read-only toward HighLevel. Returns `{ok:true, seen, ingested, skipped, errors}`; `{ok:false, error:"hl_token_missing"}` (200) without a token. Logs counts only.

Example schedule (pg_cron + pg_net), every 10 minutes looking back 30:

```sql
select cron.schedule('hl-recruit-sync', '*/10 * * * *', $$
  select net.http_post(
    url := 'https://vrykkoqgkkliqihfvgrv.supabase.co/functions/v1/hl-recruit-sync',
    headers := jsonb_build_object('content-type','application/json','x-sync-secret',(select public.get_app_secret('hl_sync_secret'))),
    body := '{"action":"poll","since_minutes":30}'::jsonb
  );
$$);
```

`ingest_lead` de-dupes on email/phone, so the old `giveaway_leads_sync` DB trigger (giveaway_leads -> candidates) can keep running alongside this. Once HighLevel -> Supabase sync is verified, it can be dropped:

```sql
drop trigger if exists giveaway_leads_sync on public.giveaway_leads;
```

## Secrets (Edge Function secrets or Supabase Vault, never committed)

Each secret is read from the Edge Function env var first, then from Supabase Vault through `public.get_app_secret(n text)` using the lowercase name (e.g. `hl_swyft_token`). Values are cached per isolate.

| Secret | Purpose |
| --- | --- |
| `HL_SWYFT_TOKEN` | HighLevel Private Integration token for the Swyft Marketing sub-account. Scopes: `contacts.write`, `contacts.readonly`, `opportunities.write`, `opportunities.readonly`. No messaging scopes needed |
| `HL_SYNC_SECRET` | shared secret for the `x-sync-secret` header on `hl-recruit-sync` |
| `HL_RECRUIT_LOCATION_ID` | optional override, default `GNY9W5yNZANtBWiDN4fW` |
| `HL_RECRUIT_PIPELINE_ID` | optional override, default `NWHoUPyjyiF90WE83dC2` ("D2D Job Recruits") |
| `HL_RECRUIT_STAGE_ID` | optional override, default `2ba18f97-b566-4c3f-807f-117e0dd415cc` ("New Lead") |
| `QUO_API_KEY` | Quo (OpenPhone) API key. Required to text real numbers |
| `QUO_FROM` | optional sender override, default +12676519760 |
| `SMS_PROVIDER` | optional: `quo` (default) or `twilio_verify` |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SID` | only for the Twilio Verify option |
| `MAX_SENDS_PER_DAY` | optional daily SMS cap, default 300 |
| `ALLOWED_ORIGINS` | optional extra comma-separated origins |

The old `HL_TOKEN` / `HL_LOCATION_ID` secrets pointed at a different sub-account and are no longer read; they can be unset.

With none of these set, only the fictional 555-01xx test numbers work (code `000000`, flagged `is_test`, never texted, never in the drawing).

## Deploy

Supabase CLI: `supabase functions deploy submit-email send-code verify-code save-profile hl-recruit-sync --no-verify-jwt --project-ref vrykkoqgkkliqihfvgrv`.
The shared helper lives in `functions/_shared/lib.ts`.

The per-IP caps are 30 email submits, 20 code sends, and 40 verifies per hour. A verified phone (including test 555-01xx numbers) can only be entered once.
