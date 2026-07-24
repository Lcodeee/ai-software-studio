import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config({ path: `${__dirname}/../.env` });

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

const RATE_LIMIT_MS = 5000; // 1 request per 5s = max 12/min, safely under 15
let lastCallTime = 0;

async function throttle() {
    const now = Date.now();
    const wait = RATE_LIMIT_MS - (now - lastCallTime);
    if (wait > 0) await new Promise(r => setTimeout(r, wait));
    lastCallTime = Date.now();
}

async function askGeminiWithRetry(prompt: string, retries = 3): Promise<string> {
    for (let i = 0; i < retries; i++) {
        try {
            await throttle();
            const response = await ai.models.generateContent({
                model: process.env.GEMINI_MODEL_TO_USE || "gemini-3.1-flash-lite",
                contents: prompt
            });
            return response.text || "";
        } catch (err: any) {
            const is429 = err?.message?.includes("429");
            const is503 = err?.message?.includes("503");
            const retryMatch = err?.message?.match(/retry in (\d+)/);
            const retryAfter = retryMatch ? parseInt(retryMatch[1]) * 1000 : 30000;
            if ((is429 || is503) && i < retries - 1) {
                console.log(`${is503 ? "503 unavailable" : "Rate limited"}. Retrying in ${retryAfter / 1000}s...`);
                await new Promise(r => setTimeout(r, retryAfter));
            } else {
                throw err;
            }
        }
    }
    throw new Error("Max retries exceeded");
}

export async function askGemini(prompt: string): Promise<string> {
    return askGeminiWithRetry(prompt);
}