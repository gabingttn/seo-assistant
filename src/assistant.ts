import { GoogleGenAI } from "@google/genai";

export const askAssistant = async (question: string) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.log('GEMINI_API_KEY not found');
    return;
  }

  const ai = new GoogleGenAI({ apiKey });

  try {
    const response = await ai.models.generateContent({
      model: 'models/gemini-3.8-flash',
      contents: question,
    });
    return response.text;
  } catch (error) {
    console.error('Gemini request failed:', error);
  }
};