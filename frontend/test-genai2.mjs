import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.EXPO_PUBLIC_GEMINI_API_KEY });

async function run() {
  try {
    const stream = await ai.models.generateContentStream({
      model: 'gemini-2.5-flash-lite',
      contents: 'Hello!'
    });
    for await (const chunk of stream) {
      process.stdout.write(chunk.text);
    }
  } catch(e) {
    console.error(e);
  }
}
run();
