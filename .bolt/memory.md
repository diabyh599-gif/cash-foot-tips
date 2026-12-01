# Project memory

## Product intent & audience

- Sports prediction web app (mobile-first) for users seeking free and VIP betting tips
- Admin/operator manages real match data and publishes predictions (Free or VIP)
- Features: daily match lists, betting accumulator challenge ("montante"), VIP code access, in-app store, admin back-office

## Brand personality & voice

- French-language interface and user communication
- Sports/betting domain tone — direct, practical, results-oriented

## Visual design & UX direction

- Dark mode interface throughout
- Mobile-first layout; production-quality, non-cookie-cutter UI
- Admin panel: 5 tabs (Matchs, Coupons/Montante, VIP, Store, API Football) accessed by tapping logo 5 times
- Lucide React icons used throughout (globe icon for API Football tab)
- API Football admin tab: date picker, search filter (team/league/country), Free/VIP toggle, one-click publish per match
- Admin labels reference "Football-Data.org" with link to football-data.org for obtaining free token

## Decisions, constraints & rationale

- **Supabase** as permanent database for pronostics, coupons, montante, VIP codes, and app settings
- **Football-Data.org** (free API) integrated for real daily match data; endpoint `api.football-data.org/v4/matches?date=YYYY-MM-DD` with `X-Auth-Token` header
- API key security: token stored server-side in `app_settings` table under key `football_data_key`; accessed only via Supabase Edge Function proxy, never exposed to client
- Edge Function declared in `config.toml`
- Match data parsed from Football-Data.org format (home/away teams, UTC time, competition, country) and mapped to existing `ApiMatch` interface so publish flow is unchanged
- Publishing a match inserts it into the site's match list with real team names, competition, and time; detailed prediction added separately from the Matchs tab
- Build and typecheck both passing

## Open questions & assumptions

- Supabase project URL and anon/service keys assumed configured via environment variables
- RLS policies on `app_settings` assumed restricted to server-only access
- Exact database schema for pronostics/coupons/montante/vip_codes not fully specified yet
- Montante (accumulator challenge) mechanics and store item details not fully defined
- No auth system details specified for admin access beyond logo-tap gesture
- Football-Data.org free tier rate limits not documented in project yet