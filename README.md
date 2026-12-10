# Groundwork — Coffee Review Insights

A single-user Next.js prototype for Ananya to analyze batches of 10–30 customer reviews. The MVP accepts pasted reviews or CSV/Excel uploads, then creates an evidence-linked report using Gemini.

## Requirements

- Node.js 22 or later
- npm
- A Gemini API key for live analysis

## Run locally

1. Install packages:

   ```powershell
   npm install
   ```

2. Copy `.env.example` to `.env.local` and put the Gemini API key in `GEMINI_API_KEY`. `GEMINI_MODEL` defaults to `gemini-3.5-flash-lite`; confirm that the model is available to your API key and review the current provider quota, pricing, and data-handling terms.

3. Start the development server:

   ```powershell
   npm run dev
   ```

   Open `http://localhost:3000`.

## Review analysis

- Paste one review per line or upload a `.csv` / `.xlsx` file whose first row contains column names.
- Choose the review-text column and optionally map rating, platform, and date columns.
- The app validates 10–30 non-empty reviews, previews imported rows, and warns about likely duplicates. Duplicates are retained unless the submitter chooses to exclude them.
- Gemini classifies sentiment, improvement opportunities, and coffee-focused themes. Sentiment counts are calculated from validated per-review labels; quotes are taken from the saved original reviews.
- If Gemini is not configured or a request fails, the batch remains saved with a visible failure state so it can be retried after configuration is corrected.

## Data and deployment notes

- Review batches are stored in SQLite at `data/coffee-insights.sqlite` by default. Set `DATABASE_PATH` to an absolute path to change it.
- The SQLite database is local persistent storage intended for a single Node.js host. Back up the `data` directory. Do not deploy this version to a serverless or multi-instance platform without moving persistence to a managed database and reviewing session storage.
- This prototype has no login or authentication. It is intended for Ananya's local use and is not a secure multi-user deployment.
- Gemini receives the submitted review text only; optional batch/review metadata is stored locally but is not sent to the model. Avoid uploading personal data. Confirm provider policies before using real customer feedback.
- There are no direct Instagram, Amazon, or Flipkart integrations in this MVP.

## Commands

```powershell
npm run dev
npm run typecheck
npm run lint
npm run build
```
