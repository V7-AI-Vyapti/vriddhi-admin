# Vridhi Admin

Admin app for Vridhi. It sits beside `vridhi` and is where labourers, skills, and jobs are managed.

## Run

```bash
npm run dev
```

Open [http://localhost:3002](http://localhost:3002). The labour app stays on port 3000. Port 3001 is left free because another local app already uses it.

## CRUDs

- `/labourers` — people who sign in on the app
- `/skills` — skills on a skill passport
- `/jobs` — roles matched to those skills

Records are stored in this browser (`localStorage`) until an API is connected. To add another CRUD, add an entry in `src/lib/resources.ts` and a page under `src/app`.
