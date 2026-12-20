# EventWiz AI — go-live checklist

This checklist separates code that can be prepared in Git from external account, deployment, legal, and real-device checks. A successful build is not proof that WhatsApp delivery or production operations are ready.

## 1. Safe pre-launch environment

- [ ] Create a dedicated production PostgreSQL database (Neon or another managed PostgreSQL provider).
- [ ] Set `DATABASE_URL` only in the hosting provider's secret manager. Never commit it or paste it into issues or chat.
- [ ] Set `APP_MODE=live` only after the checks below are complete.
- [ ] Set `WEB_ORIGIN` to the exact HTTPS frontend origin.
- [ ] Set `NODE_ENV=production`.
- [ ] Set a production `PORT` only if required by the host.
- [ ] Set `OPENAI_API_KEY` and `OPENAI_MODEL` only if live AI generation is required.
- [ ] Configure `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_ACCOUNT_ID`, `WHATSAPP_VERIFY_TOKEN`, `META_APP_SECRET`, and `WHATSAPP_GRAPH_API_VERSION` in the backend secret manager.
- [ ] Use separate credentials and databases for staging and production.

## 2. Database and accounts

- [ ] Take a database backup before applying migrations.
- [ ] Run `npm run db:migrate` once against the intended database.
- [ ] Verify all migration files were applied and review the schema.
- [ ] Do not run the demo seed command against production. The demo account/password are public sample credentials.
- [ ] Test signup, login, logout, session expiry, CSRF protection, and cross-account data isolation using non-production accounts.
- [ ] Establish a secure account recovery and email verification process before accepting paying customers.

## 3. WhatsApp and consent

- [ ] Complete Meta Business verification and register the intended WhatsApp Business phone number.
- [ ] Confirm that the access token has the minimum required permissions and is long-lived/rotated safely.
- [ ] Configure the HTTPS webhook URL `/api/webhooks/whatsapp`, verify token, app secret, and the required message subscriptions in Meta.
- [ ] Create and receive Meta approval for every template that will be used.
- [ ] Test only with numbers you control and explicit opt-in.
- [ ] Verify STOP/UNSUBSCRIBE handling, suppression, duplicate prevention, template variables, delivery callbacks, and failed-send handling.
- [ ] Obtain jurisdiction-specific privacy, marketing-consent, and messaging compliance review before sending to real guests.

## 4. Hosting and operations

- [ ] Deploy the API and frontend on HTTPS with correct CORS/origin settings.
- [ ] Configure health checks, logs, uptime monitoring, error alerts, backups, and a documented restore test.
- [ ] Add durable background workers and retry/idempotency controls before scheduled or high-volume campaigns. Current scheduled-job records are not a production worker.
- [ ] Add managed object storage and access controls before enabling image uploads.
- [ ] Configure rate limits and abuse protection for public booking endpoints, plus spam monitoring.
- [ ] Review data retention, export/deletion requests, access controls, and incident response.
- [ ] Add billing/subscription provider integration only after pricing, taxes, invoices, cancellation, and refund rules are decided.

## 5. Final acceptance tests

- [ ] CI build and automated tests pass on the pull request.
- [ ] A real organizer can create/edit/archive events and manage a guest list larger than 25 records.
- [ ] CSV import handles malformed rows, duplicates, and consent provenance as expected.
- [ ] A public visitor can discover a published service and submit a booking request; the correct organizer sees and updates it.
- [ ] Campaign preview and explicit confirmation enforce consent and suppression in both demo and staging-live test environments.
- [ ] AI-generated text contains only stored event facts and can be edited before use.
- [ ] Test mobile, desktop, keyboard navigation, and empty/error/loading states.
- [ ] Complete a small pilot with 3 local planners before broad launch.

## Current intentional limitations

- Demo mode simulates outbound delivery; it does not send WhatsApp messages.
- Scheduled jobs are persisted but no durable queue/worker executes them.
- Service image upload is disabled until managed storage is configured.
- Email verification and password recovery are not implemented.
- Meta template synchronization is not implemented; templates must be managed and approved outside the app.
- Automated tests and live integrations must be verified in CI/staging before calling this production-ready.
