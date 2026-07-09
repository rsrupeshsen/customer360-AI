require("dotenv").config();
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.post("/api/generate", async (req, res) => {
  try {
    if (!GEMINI_API_KEY) {
      return res
        .status(500)
        .json({
          error:
            "GEMINI_API_KEY is not set on the server. Add it to your .env file.",
        });
    }

    const { prompt } = req.body;
    if (!prompt) {
      return res
        .status(400)
        .json({ error: 'Missing "prompt" in request body.' });
    }

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.4 },
        }),
      },
    );

    const data = await geminiRes.json();

    if (data.error) {
      return res
        .status(geminiRes.status || 500)
        .json({ error: data.error.message || "Gemini API error" });
    }

    const candidate = data.candidates && data.candidates[0];
    const textPart =
      candidate &&
      candidate.content &&
      candidate.content.parts &&
      candidate.content.parts[0];

    if (!textPart || !textPart.text) {
      return res
        .status(500)
        .json({ error: "No response text returned from Gemini." });
    }

    res.json({ text: textPart.text });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Unexpected server error: " + err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Customer 360 running at http://localhost:${PORT}`);
});
