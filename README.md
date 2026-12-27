# BreatheWell COPD

A bilingual web app for people living with chronic obstructive pulmonary disease (COPD). Patients can record daily symptoms, see how their breathing has changed, and bring a concise report to a clinical appointment.

[Open the web app](https://personal-health-manager-mu.vercel.app/) · [Try the hackathon demo](https://personal-health-manager-mu.vercel.app/?demo=1)

> **Hackathon prototype.** Use fictional data for testing. The app provides educational summaries and general adult reference ranges. It cannot diagnose illness, prescribe treatment, or determine an individual's oxygen target. Follow your clinician's COPD action plan.

## Try the demo

1. Open the demo link and sign in. New users can sign up with email and password and confirm their email.
2. On **Dashboard**, review the fictional patient's latest vital signs and 10-day trend.
3. Select **Explore 30-day history**. Choose 7, 15, or 30 days. Switch between oxygen saturation, heart rate, breathlessness, and cough. The dashed line marks a simulated care-plan review on day 54.
4. Compare the review day with the last three days. The fictional improvement illustrates how to read the charts. It does not demonstrate a treatment effect.
5. Choose **View my records** or **View my dashboard** to leave the demo. The demo readings are stored separately in Supabase as rolling day offsets and never added to the patient's saved history.

## What patients can do

| Screen | Features |
| --- | --- |
| Dashboard | Review five vital signs, flagged readings, home-care guidance, and recent check-ins. Missing readings can fall back to yesterday, with dates shown. Blood pressure values stay paired. |
| Daily check-in | Record vital signs, breathing symptoms, medication and inhaler use, activity, and notes. Optionally attach lab reports, lung function tests, or imaging reports. |
| AI insights | Compare a selected day with earlier entries, generate a summary, and add an optional local forecast for activity planning. |
| History & reports | Explore trends, revisit saved check-ins and AI answers, and generate a weekly report. |
| Ask AI | Ask questions, optionally include recent records, or submit a report for a plain-language explanation. |
| Learn | Explore breathing exercises and home rehabilitation resources. |
| Profile | Manage AI consent, the clinician's written plan, and a patient-entered medication list. |

The interface supports **English and Hindi**. Use the report's print option and select **Save as PDF**, or copy the report to share. The profile medication list is excluded from these exports unless selected. Review the full report for sensitive information before sharing.

## How the app works

- **Frontend** — Next.js App Router, React, TypeScript, Tailwind CSS, and Recharts.
- **Accounts and storage** — Supabase Auth, PostgreSQL, and a private Storage bucket. Check-ins support up to eight PDF, JPEG, or PNG attachments of up to 10 MB each.
- **AI** — The [server route](app/api/ai/route.ts) verifies the user before calling the OpenAI Responses API. Daily comparisons and reference checks run without model calls. The header tracks token usage by activity in the current browser.
- **Weather** — Optional Open-Meteo city search and forecasts. The weather lookup uses location information, without patient readings.

### Data handling

The app saves check-ins and AI outputs to the signed-in account. [AI output storage](app/api/ai/saveOutput.ts) uses version checks to avoid replacing newer readings with older summaries. When AI is enabled, relevant inputs are sent to OpenAI for processing.

Daily check-in attachments and **Ask AI** uploads serve different purposes. Check-in files stay in private storage. For an AI explanation, explicitly select a PDF, JPEG, or PNG up to 5 MB and consent to sending it to OpenAI. The app saves the explanation without retaining the original Ask AI upload. Hosting request limits may further restrict uploads.

## Run locally

Use Node.js 22 or 24, npm, a Supabase project, and an OpenAI API key with available credits for AI features.

~~~bash
git clone https://github.com/sachinvrm392/PersonalHealthManager.git
cd PersonalHealthManager
npm ci
~~~

### 1. Configure Supabase

In a fresh project, run the SQL files once in the Supabase SQL editor, in this order.

1. [Patient profiles, check-ins, and account functions](supabase/migrations/20261226_profile.sql)
2. [Private report bucket and access policies](supabase/migrations/20261227_checkin_reports.sql)

3. [Fictional history for the 60-day demo](supabase/migrations/20261228_demo.sql)

Enable email/password sign-up and email confirmation. Configure the site URL and allowed redirects for your environment, including `http://localhost:3000` for local development.

### 2. Configure the environment

If `.env.local` does not exist, copy [.env.example](.env.example) to `.env.local` in the repository root. Set these values locally.

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public anonymous key for that project |
| `OPENAI_API_KEY` | Server-side OpenAI project key |
| `OPENAI_MODEL` | Optional model override. Defaults to `gpt-4.1-mini`. |

Never commit `.env.local`, expose the OpenAI key in browser code, or use a Supabase service role key as the public key.

### 3. Start the app

~~~bash
npm run dev
~~~

Open [localhost:3000](http://localhost:3000). To test a production build, stop the development server and run `npm run build` followed by `npm start`.

## Deploy and verify

Import the repository into Vercel as a Next.js project. Set the environment variables for the intended deployment, add the deployed URL to Supabase Auth, and redeploy after configuration changes.

Before a demo, verify these flows with fictional data.

- Sign up, confirm the email, and check that signing out hides the dashboard.
- Save a check-in, reload the app, and confirm the reading appears in history.
- Use a second test account to verify that the first account's records and attachments are inaccessible.
- Generate a summary with AI consent enabled. Check the saved response and token counter.
- Preview a PDF with the medication list excluded and again with it included.

The prototype uses a 15-day account trial. Payments are disabled. See [SETUP.md](SETUP.md) for additional setup notes.
