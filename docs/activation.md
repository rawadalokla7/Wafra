# Deployment and optional services

## Static app

Use Node 22 and build with npm. GitHub Pages uses /Wafra/ as VITE_BASE_PATH. A root deployment uses /. The build creates an index in each route directory. Keep the public demo free of real personal data.

## Local n8n demonstration

1. Import [the inactive workflow](../automation/wafra-demo.json) in an isolated local n8n instance. Choose **Run sample** for a synthetic check. The fixture yields 7,800.00 SAR net and an 87% food budget indicator.
2. For the interactive run, use Demo → Settings → Local automation → Download demo summary. The JSON has category totals and anonymous goal values, without wallet names, transaction notes or user IDs. Inspect the file before use.
3. Start the test listener on the workflow's local webhook. Keep n8n bound to loopback. Run the command below with the path to your downloaded demo summary.

```sh
npm run demo:report -- /path/to/wafra-demo-summary.json
```

The helper posts to 127.0.0.1 port 5678 and refuses redirects. The workflow returns selected-month net, trailing seven-day expenses, recurring amounts, budget thresholds and remaining savings. There is no email, background schedule or live account integration.

## Deferred Supabase setup

Cloud mode defaults to off. Use a new dedicated project only. Never point these migrations at a shared application database. The legacy schema.sql belongs to the old simulation and must not be applied.

1. Run npm run test:db locally. Review [the migration](../supabase/migrations/202612180001_finance_books.sql) and apply it once to the new staging database. It expects Supabase Auth and its standard roles.
2. Authorize the exact app URL and the account/ and reset-password/ redirects, including the complete project subpath. Configure email confirmation, a six-digit OTP email template if using codes, and TOTP. Confirm delivery and rate limits in staging.
3. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY with a public project URL and publishable client key. Never use a secret or service-role key. Set VITE_ENABLE_CLOUD=true only on an isolated staging build.
4. Confirm signup, password recovery, OTP, TOTP enrollment, sign-out and a fresh sign-in. Test two distinct users, denied reads at low assurance for enrolled users, stale writes and manual backup restoration. Review service logs and recovery options.
5. Only after hosted checks, enable the cloud build for the dedicated deployment. The GitHub workflow reads WAFRA_ENABLE_CLOUD from repository variables and URL and public client key from Actions secrets.

The local DB test uses PostgreSQL with mock identity functions. It cannot verify authentication, email delivery or the settings of any hosted account. The application has no automated cloud account deletion endpoint. Maintain a verified deletion process before onboarding external users. Neither enabling a cloud build nor login uploads an existing local ledger automatically.
