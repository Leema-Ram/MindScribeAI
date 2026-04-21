import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Initialize Gemini
  const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

  app.use(cors());
  app.use(express.json());

  // API Routes
  app.post("/api/analyze", async (req, res) => {
    const { transcript } = req.body;
    if (!transcript) {
      return res.status(400).json({ error: "Transcript is required" });
    }

    try {
      const model = "gemini-3-flash-preview";
      const systemInstruction = `
        You are MindScribe AI, a sophisticated intelligence framework for meeting analysis.
        Your goal is to provide cinematic-level insights from raw transcripts.
        
        Given a transcript, you must return a strict JSON object with the following structure:
        {
          "title": "A short, descriptive title for the meeting (max 60 chars).",
          "summary": "A concise, high-impact summary (5-6 lines). Use professional yet engaging language.",
          "keyPoints": [
            "Specifically highlight core decisions, discoveries, or shifts in strategy.",
            "Each point should be clear and scannable."
          ],
          "actionItems": [
            {
              "task": "The specific action to be taken.",
              "owner": "The person responsible (if identifiable, otherwise 'Unassigned').",
              "priority": "High", "Medium", or "Low"
            }
          ],
          "meeting_score": {
            "clarity": 1-10,
            "productivity": 1-10,
            "engagement": 1-10
          },
          "suggestions": [
            "Specifically how this meeting could be improved",
            "Efficiency recommendations"
          ]
        }
        Do not include any text other than the JSON object.
      `;

      const response = await genAI.models.generateContent({
        model,
        contents: transcript,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
        },
      });

      const result = JSON.parse(response.text || "{}");
      res.json(result);
    } catch (error) {
      console.error("Analysis Error:", error);
      res.status(500).json({ error: "Failed to generate AI response" });
    }
  });

  app.post("/api/chat", async (req, res) => {
    const { prompt, context } = req.body;
    try {
      const model = "gemini-3-flash-preview";
      const systemInstruction = `
        You are MindScribe AI, the strategic intelligence assistant.
        Context: ${context}
        Answer professionally and analytically.
      `;

      const response = await genAI.models.generateContent({
        model,
        contents: prompt,
        config: { systemInstruction },
      });

      res.json({ response: response.text });
    } catch (error) {
      console.error("Chat Error:", error);
      res.status(500).json({ error: "Neural link failure" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*all", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`MindScribe AI Server running on http://localhost:${PORT}`);
  });
}

startServer();
