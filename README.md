# MC Mart Limited — mcmartlimited.com (React + Laravel + MySQL on cPanel)

Replaces the Lovable/Supabase site (`contactmdariful/mcmart-5d2e4ec6`) with the ChinaStoreBD code base
(`contactmdariful/chinastorebdb` @ 621c8c8). Both of those repositories are read-only sources.

## Requirements
- ChinaStoreBD's full admin panel, landing-page builder and templates.
- MC Mart's landing designs unchanged, as templates; same `/p/<slug>` links; same homepage choice.
- No customer or order data lost; order rules behave as on the old site (checkout OTP, advance payment on,
  order limit, fraud / courier rating, couriers, Meta / TikTok / GA4 tracking).

## Status
| Step | State |
|---|---|
| Code base copied, deploy separated (`mcmart-app`, scheduler off until switch-over) | done |
| Database additions and data import | todo |
| Order rules and integrations | todo |
| Landing pages and templates | todo |
| Deploy, import, verify, DNS switch | todo |

Secrets live only in GitHub Actions secrets. Never commit customer data or keys.
