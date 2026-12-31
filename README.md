# Glitch

One page to report a bug or odd behavior in an app, in Portuguese and English.

The form validates in the browser and posts to `POST /api/reports`. The
API creates a GitHub issue on this repository after every attachment is
committed to the `glitch-attachments` branch.

## Run

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env.local` and set `GITHUB_TOKEN` on the server.
`DISCORD_WEBHOOK_URL` is optional; when it is unset, Discord notify is
skipped.

Open http://localhost:3000. Use `?app=<id>` to prefill the app. Use
`?lang=pt` or `?lang=en` to choose the language; otherwise the browser
language is used.

| App         | id            |
| ----------- | ------------- |
| Portfólio   | `portfolio`   |
| Pocket      | `pocket`      |
| Belt        | `belt`        |
| Pomodoo     | `pomodo`      |
| Finance App | `finance-app` |

## Check

```bash
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
```
