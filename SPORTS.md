# Updating the training log with Intervals.icu

Run the command locally on Node 24 or newer. It writes only aggregate statistics to src/activities.json. All accessible activities, including your private ones, can contribute to the public totals. No routes, titles, IDs or credentials are published.

## First connection

1. Open https://intervals.icu/settings and generate a personal API key under Developer Settings.
2. Create .env.sports in the repository root. This file is ignored by Git. Keep the key private and off Cloudflare.
3. Add the following line using your own key.

```
INTERVALS_API_KEY=your_personal_key
```

Run `npm run sports -- --preview`. Compare the counts and distances with your activity calendar. Athlete 0 refers to the owner of the key. No separate athlete ID is needed.

Intervals.icu cannot supply details imported from Strava. By default the command stops if it finds restricted records, even when --allow-decrease is passed. If your activities only come from Strava, this API alone cannot recreate your history. For future sessions use direct device uploads where supported. See https://forum.intervals.icu/t/api-access-to-intervals-icu/609 for limitations.

## Athlete dashboard

Run `npm run dashboard` to refresh src/athlete.json. This is independent of the lifetime activity import. It fetches the last 84 complete days in Kolkata. Only weekly statistics and coverage counts are saved. The public page displays the selected 4, 8 or 12 weeks. Missing recovery samples are excluded and weeks with fewer than three readings are suppressed. Dashboard activity totals exclude restricted records and exact duplicate workouts.

Review `git diff -- src/athlete.json`, run `npm run build`, then commit the updated file and push to refresh the deployed site. Never commit .env.sports.

## Multiple sources and recovery

Run `npm run sports -- --wellness` for a local 28-day preview of sleep, resting heart rate and HRV. Missing values are excluded. The HRV and SDNN fields stay separate. This command never writes the portfolio file.

The activity preview reports counts per source. Identical sport, local start time, distance, moving time, elevation and trainer flag across different sources count once. Conflicting metrics at the same start time stop the update. Slightly shifted start times cannot reliably be matched. Check the Intervals calendar for duplicate uploads.

If you have verified that restricted records are already covered by other sources, use `npm run sports -- --readable-only --preview`, then `npm run sports -- --readable-only`. This ignores hidden entries entirely and cannot recover any of their data. Counts that decrease still require a separate explicit override. Keep the existing snapshot if coverage is uncertain.

## Routine update

```sh
npm run sports
git diff -- src/activities.json
npm run build
git add src/activities.json
git commit -m "Refresh training log" -- src/activities.json
git push
```

The activity command reads the full history from 1970 in two-year windows for recent years and one older archive window so old edits and deletions can be reflected. An interrupted request leaves the previous file untouched. If rate limited, wait for the read quota to reset. A drop in any activity count requires review and `npm run sports -- --allow-decrease`. Do not override this warning if the wrong account was used.

Dates use each activity’s local year and the snapshot day in Kolkata. Endurance rides are the subset of rides at least 200 km long. Each activity counts once in its highest qualifying distance band. Trainer and virtual flags determine indoor totals. These conventions can differ from the previous manually supplied figures. Edit scripts/stats.mjs to adjust them. Achievement cards and certificate files stay curated separately.

Run `npm run test:sports` to check the calculation rules without credentials.


## Optional direct Strava import

This requires an existing Strava developer application. Add --strava to each sports command to select this source instead of Intervals.icu.



1. Create or open your app at https://www.strava.com/settings/api and use localhost for the authorization callback domain. The command listens on the local loopback interface at 127.0.0.1 port 48761.
2. Create .env.sports in the project root with your own values.

```
STRAVA_CLIENT_ID=your_numeric_client_id
STRAVA_CLIENT_SECRET=your_client_secret
```

3. Run `npm run sports -- --strava --preview` and open the printed authorization link. Authorize your own account. The read scope includes private activities for lifetime totals. Their statistics contribute to the public aggregates. Review those totals before publishing. No individual records, GPS coordinates or activity titles are saved. The rotating refresh token stays in .env.strava-token. Both files are ignored by Git.
4. Run `npm run sports -- --strava` to save the snapshot. To reconnect after revoking access, use `npm run sports -- --connect`.


## Daily GitHub Actions refresh

Add INTERVALS_API_KEY under repository Settings → Secrets and variables → Actions. Use a rotated personal key. Never check in .env.sports. Push the workflow, dashboard source, importer, tests, package scripts and initial src/athlete.json to main together. Run Refresh athlete dashboard manually once from Actions to verify permissions. The workflow needs permission to push src/athlete.json to main and a Git-connected Cloudflare Pages deployment. If branch rules block direct pushes the job will fail without overwriting main.

The scheduled run targets 06:00 Asia/Kolkata. GitHub can delay or skip scheduled runs. The workflow only updates the 12-week dashboard. The lifetime log is intentionally independent.
