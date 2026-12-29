# MC Mart Limited — mcmartlimited.com (React + Laravel + MySQL on cPanel)

Replaces the Lovable/Supabase site (`contactmdariful/mcmart-5d2e4ec6`) with the ChinaStoreBD code base
(`contactmdariful/chinastorebdb` @ 621c8c8). Both of those repositories are read-only sources.

## Requirements
- ChinaStoreBD's full admin panel, landing-page builder and templates.
- MC Mart's landing designs unchanged, as templates; same `/p/<slug>` links; same homepage choice.
- No customer or order data lost; order rules behave as on the old site (checkout OTP, advance payment on,
  order limit, fraud / courier rating, couriers, Meta / TikTok / GA4 tracking).

## Notes from the live data
- Homepage product: `prosta-genix-plus`. Active landing pages: that one and `prosta-genix-plus-offer`.
- Advance payment, checkout OTP and order limit (1 per 72 h) are ON.
- Old order numbers are not numeric (e.g. `SM-…`); new orders must keep the old format.
- The inactive free-sample product uses images hosted on `mcmart.lovable.app`; copy them before Lovable is closed.
- Server check: PHP 8.3, MariaDB 11.4, empty database, domain folder holds only cPanel defaults, no Node.

## Status
| Step | State |
|---|---|
| Code base copied, deploy separated (`mcmart-app`, scheduler off until switch-over) | done |
| Database additions and data import | rehearsal passed (MySQL 8): every table, row and column matches. Files (images) still to copy |
| Order rules and integrations | next: port `create-order-secure` (OTP, rating/advance, order limit, duplicate, fraud), order number format, Pathao, tracking (Meta/TikTok/GA4), cron jobs |
| Landing pages and templates | todo |
| Deploy, import, verify, DNS switch | todo |

Secrets live only in GitHub Actions secrets. Never commit customer data or keys.
