import { createClient } from "@supabase/supabase-js";

// Use the patient's bearer token and the same versioned transaction as check-ins.
export async function saveOutput(auth: string, expected: number, entry: any) {
  const client = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: { headers: { Authorization: auth } },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    },
  );
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data, error } = await client.rpc("open_profile");
    if (error || !data?.payload || !data.remaining) return null;
    const profile = data.payload;
    const concurrent = profile.version !== expected;
    const archive = profile.reportHistory || [];
    if (!archive.some((item) => item.id === entry.id)) {
      profile.reportHistory = [entry, ...archive];
      // Never label a result based on older readings as the current summary.
      if (!concurrent && (entry.kind === 0 || entry.kind === 2))
        profile.answers = {
          ...profile.answers,
          [entry.date + entry.hi + entry.kind]: entry.answer,
        };
      if (!concurrent && entry.kind === 3) profile.reviewed = entry.answer;
      const result = await client.rpc("write_profile", {
        payload: profile,
        expected: profile.version,
      });
      if (result.error) {
        if (result.error.code === "P0001") continue;
        return null;
      }
      profile.version = result.data;
    }
    return { profile, concurrent };
  }
  return null;
}
