# seekreto-rewards
Seekreto Reward System

## Lifetime badges

Member badges count lifetime stamp transactions, excluding redemptions. Run
[`supabase/lifetime-badge.sql`](./supabase/lifetime-badge.sql) once in the
Supabase SQL Editor so members can retrieve their own badge total without
granting client access to the transactions table.

## Member stamp cooldown

Run [`supabase/stamp-cooldown.sql`](./supabase/stamp-cooldown.sql) in the
Supabase SQL Editor to enforce a 10-minute cooldown between earned stamps for
each member, across staff sessions and cards. Redemptions are not affected.

## Staff announcement access

The staff announcement editor is enabled when the signed-in Supabase Auth
user has `app_metadata` set to `{"role":"admin"}`. Assign this trusted metadata
to staff accounts in Supabase Auth (or through a server-side Admin API). Do not
use `user_metadata` for authorization because users can edit their own user
metadata, and never expose the Supabase service-role key in the browser.
