import { GoogleGenerativeAI } from "@google/generative-ai";

export default async function handler(req, res) {
  console.log("🧠 Gemini API route active");

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const body = await req.json?.() || req.body;
    const prompt = body?.prompt || "Describe the shape of a torus";

    console.log("Received prompt:", prompt);

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("Missing GEMINI_API_KEY");
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "models/gemini-2.5-flash",
    });

    const result = await model.generateContent(prompt);
    const output = result.response.text();

    console.log("✅ Gemini output:", output);
    return res.status(200).json({ output });
  } catch (err) {
    console.error("Gemini API Error:", err);
    return res.status(500).json({ error: err.message });
  }
}
