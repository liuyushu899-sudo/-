import { GoogleGenAI, Type } from "@google/genai";
import { GeneratedWish } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateLuxuryWish = async (): Promise<GeneratedWish> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: "Generate a short, poetic, and ultra-luxurious Christmas/Holiday greeting for a high-end jewelry or fashion brand's interactive digital card. The tone should be elegant, timeless, and golden.",
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: "A short, elegant 2-4 word title." },
            message: { type: Type.STRING, description: "A poetic sentence (max 20 words) conveying warmth and luxury." }
          },
          required: ["title", "message"]
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as GeneratedWish;
    }
    
    throw new Error("No response text");
  } catch (error) {
    console.error("Gemini generation failed:", error);
    // Fallback in case of API issues
    return {
      title: "Golden Horizons",
      message: "May your holidays shimmer with the timeless elegance of gold and the promise of a brilliant new year."
    };
  }
};
