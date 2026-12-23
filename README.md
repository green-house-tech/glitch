# Glitch

One page to report a bug or odd behavior in an app, in Portuguese and English.

This repository holds the visual frontend only. The form validates in the
browser and sends nothing: there is no API yet.

## Run

```bash
npm install
npm run dev
```

Open http://localhost:3000. Use `?app=<id>` to prefill the app. Use
`?lang=pt` or `?lang=en` to choose the language; otherwise the browser
language is used.

| App                           | id                    |
| ----------------------------- | --------------------- |
| Portfólio                     | `portfolio`           |
| Pocket                        | `pocket`              |
| Belt                          | `belt`                |
| Pomodo                        | `pomodo`              |
| finance-app                   | `finance-app`         |
| Lista de espera do mydreamjob | `mydreamjob-waitlist` |

## Check

```bash
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
```
