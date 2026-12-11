import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.AI_API_KEY,
});

export const AI_MODEL = process.env.AI_MODEL || "openrouter/free";

export const cleanGeneratedHtml = (rawCode: string): string =>
  rawCode
    .replace(/```[a-z]*\n?/gi, "")
    .replace(/```/g, "")
    .trim();

export default openai;