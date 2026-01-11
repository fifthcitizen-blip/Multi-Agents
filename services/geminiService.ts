
import { GoogleGenAI, Type } from "@google/genai";
import { Email, EmailPriority } from "../types";
import { WATCH_KEYWORDS, MY_COMPANY } from "../constants";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

export const analyzeEmail = async (email: Email) => {
  const model = "gemini-3-flash-preview";
  
  const prompt = `
    Analyze this incoming email and perform the following:
    1. Determine if it's high priority. (Utmost priority if it mentions any of: ${WATCH_KEYWORDS.join(', ')} AND has an attachment).
    2. Extract the sender's business profile/industry.
    3. Determine the sentiment (interested, uninterested, neutral).
    4. Generate 3 short bullet points (1 sentence each) explaining why ${MY_COMPANY.name} is a perfect fit for their specific business needs, given our mission: "${MY_COMPANY.mission}".

    Email Details:
    From: ${email.from}
    Subject: ${email.subject}
    Body: ${email.body}
    Has Attachment: ${email.hasAttachment}

    Return the analysis as a JSON object.
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            priority: { type: Type.STRING, description: "LOW, NORMAL, HIGH, or UTMOST" },
            businessProfile: { type: Type.STRING },
            sentiment: { type: Type.STRING, description: "interested, uninterested, neutral" },
            customizedBullets: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["priority", "businessProfile", "sentiment", "customizedBullets"]
        }
      }
    });

    const result = JSON.parse(response.text);
    return result;
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return null;
  }
};
