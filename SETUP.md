# Personal Health Manager

Run npm ci, npm run build and npm start. Open http://localhost:3000. Use fictional data in the default demo. Account access is under Profile → Account.

## AI

Copy .env.example to .env.local only if there is no local configuration. Set OPENAI_API_KEY to a funded project key. Keep it server-side. Restart after changes. Use Profile to control AI consent. Doctor plans stay in their original wording. A local comparison works even without AI.

## Accounts

Create a Supabase project. Run the SQL migration once in its SQL editor. Enable Google in Authentication → Providers using your Google client ID and secret. Add the callback shown by Supabase to Google OAuth redirects. Add the app origin in Supabase URL Configuration. Put the project URL and public anon key in NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY. Rebuild. Test with two separate accounts before entering patient data. Verify one cannot view another's data and that deleting a test account removes only its own records.

## Vercel

Import the GitHub repository, choose Next.js and set the same environment variables in Project Settings. Keep deployments protected while testing. Rebuild after changing credentials. Large uploads can exceed the hosting request limit. The trial tracks signed-in accounts only. Payments are disabled.

## Demo

Start on Dashboard. Enter fictional oxygen 94 and pulse 80, choose symptoms, record activity, review and save. Inspect calculated changes, then the AI explanation when funded. Switch to Hindi, open History and print a weekly report. Show the token breakdown and finish with Learn. Reset from Profile.
