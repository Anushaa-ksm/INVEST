const { GoogleGenAI } = require("@google/genai");

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const chatWithGemini = async (req, res) => {
  const { message, history } = req.body;

  try {
    if (!message) {
      return res.status(400).json({ error: "Message is required." });
    }

    // Build the contents array from history + new message
    // The new SDK uses a 'contents' array with role + parts format
    const cleanHistory = (history || []).filter((_, index) => {
      // Ensure history starts with a 'user' role message
      if (index === 0) return history[0]?.role === "user";
      return true;
    });

    const contents = [
      ...cleanHistory.map((entry) => ({
        role: entry.role, // 'user' or 'model'
        parts: [{ text: entry.parts?.[0]?.text || entry.content || "" }],
      })),
      {
        role: "user",
        parts: [{ text: message }],
      },
    ];

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents,
      config: {
        systemInstruction:
          "Answer the question !",
      },
    });

    const text = response.text.trim();
    res.status(200).json({ reply: text });
  } catch (error) {
    console.error("Gemini Error Details:", error.message);
    res.status(500).json({ error: error.message });
  }
};

module.exports = { chatWithGemini };