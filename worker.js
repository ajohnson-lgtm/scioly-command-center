import { GoogleGenAI } from "@google/genai";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/coach" && request.method === "POST") {
      try {
        const { prompt, context } = await request.json();
        const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });

        const response = await ai.models.generateContent({
          model: "gemini-flash-latest",
          contents: prompt,
          config: {
            systemInstruction: `You are the 2026–2027 Science Olympiad Coach for ${context.eventTitle} (${context.division}, ${context.activeTier}). Verified Rules: ${JSON.stringify(context.rules2027)}. Answer clearly, concisely, and match quiz difficulty to ${context.activeTier}.`,
          },
        });

        return Response.json({ reply: response.text });
      } catch (error) {
        return Response.json(
          { error: "Coach service unavailable. Verify GEMINI_API_KEY in Cloudflare." },
          { status: 500 }
        );
      }
    }

    return env.ASSETS.fetch(request);
  },
};
