const examples = [
  "Compare two fictional check-ins. Yesterday: oxygen 95%, mild cough. Today: oxygen 94%, moderate cough.",
  "What is COPD? Define it in plain language.",
  "Summarize this fictional week for a mock appointment. Walking minutes Mon–Sun: 15,20,15,10,15,10,10. Cough mild on days 1–5, moderate on days 6–7.",
  "Explain the labels in this fictional report: Heart rate 78 bpm, oxygen saturation 95%. Define the units only.",
];

const topics = [
  "Write a daily symptom diary template. Output the exact placeholder [[DATA]] on its own line, then one general question to ask a doctor about day-to-day changes. Do not invent facts.",
  "Define COPD in everyday language.",
  "Explain SpO2 and what a pulse oximeter measures.",
  "Suggest three general questions to ask at a routine COPD appointment.",
  "Write a weekly visit summary template. Output the exact placeholder [[DATA]] on its own line followed by two general questions for the visit. Do not invent facts.",
];
export async function generateExample(
  kind: number,
  hi: boolean,
  topic?: number,
) {
  const key = process.env.GEMINI_API_KEY?.trim();
  const model = "gemini-3.1-flash-lite";
  const fail = (status: number) =>
    Response.json({ reason: "gemini" }, { status });
  if (!key) return fail(503);
  if (!Number.isInteger(kind) || !examples[kind]) return fail(400);
  if (topic !== undefined && (!Number.isInteger(topic) || !topics[topic]))
    return fail(400);
  const prompt =
    "For a software demo, respond in " +
    (hi ? "Hindi" : "English") +
    " in 3 short plain-text sentences. Follow the fixed educational task. Never assume individual readings. No medical advice, risk assessment, diagnosis or treatment. " +
    (topic === undefined ? examples[kind] : topics[topic]);
  const response = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/" +
      model +
      ":generateContent",
    {
      method: "POST",
      headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(30000),
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 500, temperature: 0.2 },
      }),
    },
  );
  if (!response.ok) return fail(response.status === 429 ? 429 : 502);
  const result = await response.json();
  const meta = result.usageMetadata;
  const answer = result.candidates?.[0]?.content?.parts
    ?.filter((part) => !part.thought)
    .map((part) => part.text)
    .join("")
    .trim();
  return Response.json({
    answer,
    id: result.responseId || crypto.randomUUID(),
    model: result.modelVersion || model,
    kind,
    usage: meta
      ? {
          input_tokens: meta.promptTokenCount ?? 0,
          output_tokens: meta.totalTokenCount - (meta.promptTokenCount ?? 0),
          total_tokens: meta.totalTokenCount,
        }
      : null,
  });
}
