# Personal Health Manager

Run npm ci, npm run build and npm start. Open http://localhost:3000. Use Sign up and confirm the email before signing in.

## AI

Copy .env.example to .env.local only if there is no local configuration. Set OPENAI_API_KEY to a funded project key. Keep it server-side. Restart after changes. Use Profile to control AI consent. Doctor plans stay in their original wording. A local comparison works even without AI.

## Accounts

Create a Supabase project. Run the SQL migration once in its SQL editor. Enable email and password registration and email confirmation in Supabase Authentication. Confirm your email using the link before signing in. Add the app origin in Supabase URL Configuration. Put the project URL and public anon key in NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY. Rebuild. Test with two separate accounts before entering patient data. Verify one cannot view another's data and that deleting a test account removes only its own records.

## Vercel

Import the GitHub repository, choose Next.js and set the same environment variables in Project Settings. Keep deployments protected while testing. Rebuild after changing credentials. Large uploads can exceed the hosting request limit. The trial tracks signed-in accounts only. Payments are disabled.

## Test account

Use fictional readings in a confirmed test account. Sign out and refresh to verify the landing page.
