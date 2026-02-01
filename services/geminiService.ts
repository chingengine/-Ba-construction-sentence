import { GoogleGenAI, Type } from "@google/genai";
import { Difficulty, SentenceData } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const SYSTEM_INSTRUCTION = `
You are an International Chinese Education Expert specializing in the "Three-One Grammar" theory.
Your task is to generate practice content for the "Ba" sentence (把字句) for the "New Year's Eve Cleaning" (除夕大扫除) scenario.

Core Concept:
1. Situation: Chinese New Year preparations. Atmosphere must be festive.
2. Function: "Disposal" (处置) and "Displacement" (位移).
3. Structure: "Subject + 把 + Object + Verb + Result/Direction".

Requirements:
- Vocabulary Level: HSK 3-4.
- Contexts: Couplets, Fu character, Lanterns, Cleaning, Dinner, Clothes, Flowers.
- Output: JSON.
- Visuals: Provide prompts to generate REALISTIC images for the object and target.
`;

const FESTIVE_TOPICS = [
  "贴春联 (Pasting Spring Festival couplets)",
  "贴福字 (Pasting the 'Fu' character)",
  "挂红灯笼 (Hanging red lanterns)",
  "贴窗花 (Sticking window paper-cuts)",
  "挂年画 (Hanging New Year paintings)",
  "扫除灰尘 (Sweeping away the dust)",
  "擦玻璃 (Wiping the windows)",
  "收拾旧衣服 (Tidying up old clothes)",
  "摆放年夜饭 (Arranging the New Year's Eve dinner)",
  "搬花盆 (Moving flower pots)"
];

async function generateImage(description: string): Promise<string | undefined> {
  if (!description) return undefined;
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          { text: `Generate a realistic, high-quality, isolated icon of: ${description}. The style should be like a 3D asset or high-quality sticker. White background. No text.` }
        ],
      },
    });
    
    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return undefined;
  } catch (e) {
    console.error("Image generation failed", e);
    return undefined;
  }
}

export const generateBaSentence = async (difficulty: Difficulty): Promise<SentenceData> => {
  const randomTopic = FESTIVE_TOPICS[Math.floor(Math.random() * FESTIVE_TOPICS.length)];

  let difficultyPrompt = "";
  switch (difficulty) {
    case Difficulty.EASY:
      difficultyPrompt = "Simple displacement. E.g., 'Put the couplets on the door.'";
      break;
    case Difficulty.MEDIUM:
      difficultyPrompt = "Action result. E.g., 'Wipe the table clean.' or 'Move the flower pot.'";
      break;
    case Difficulty.HARD:
      difficultyPrompt = "Complex complements. E.g., 'Hang the lantern high up.'";
      break;
  }

  const prompt = `Generate 1 unique Chinese "Ba" sentence about: ${randomTopic}.
  Difficulty: ${difficulty}.
  ${difficultyPrompt}
  
  Return strictly valid JSON matching the schema.
  
  For 'visualData':
  1. 'objectEmoji': A fallback emoji.
  2. 'objectImagePrompt': A short English description to generate a realistic image of the OBJECT being moved (e.g. "A red Chinese New Year lantern", "A plate of dumplings").
  3. 'targetImagePrompt': A short English description to generate a realistic image of the TARGET location (e.g. "A wooden front door", "A dining table with a tablecloth").
  4. 'targetPosition': Where it goes.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            parts: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "The 5 sentence parts in CORRECT order: [Subject, 把, Object, Verb, Result]",
            },
            translation: { type: Type.STRING },
            visualData: {
              type: Type.OBJECT,
              properties: {
                objectEmoji: { type: Type.STRING },
                targetEmoji: { type: Type.STRING },
                objectImagePrompt: { type: Type.STRING, description: "Prompt for generating the object image" },
                targetImagePrompt: { type: Type.STRING, description: "Prompt for generating the target image" },
                targetPosition: { 
                  type: Type.STRING, 
                  enum: ['door', 'window', 'wall', 'cabinet', 'table', 'floor']
                }
              },
              required: ["objectEmoji", "targetEmoji", "targetPosition", "objectImagePrompt", "targetImagePrompt"]
            }
          },
          required: ["parts", "translation", "visualData"]
        }
      }
    });

    if (!response.text) {
      throw new Error("No text returned from Gemini");
    }

    const data = JSON.parse(response.text);
    const parts: string[] = data.parts;

    // Generate Images in Parallel
    const [objectImage, targetImage] = await Promise.all([
        generateImage(data.visualData.objectImagePrompt),
        generateImage(data.visualData.targetImagePrompt)
    ]);

    // Assign colors
    const colors = [
      "bg-stone-100 border-stone-300 text-stone-800", // Subject
      "bg-red-100 border-red-300 text-red-800",       // Ba
      "bg-amber-100 border-amber-300 text-amber-800",  // Object
      "bg-emerald-100 border-emerald-300 text-emerald-800", // Verb
      "bg-cyan-100 border-cyan-300 text-cyan-800"      // Result
    ];

    const identifiedParts = parts.map((text, index) => ({
      id: `part-${index}-${Date.now()}`,
      text,
      color: colors[index]
    }));

    const scrambledParts = [...identifiedParts].sort(() => Math.random() - 0.5);

    return {
      parts,
      translation: data.translation,
      scrambledParts,
      visualData: {
          ...data.visualData,
          objectImage,
          targetImage
      }
    };

  } catch (error) {
    console.error("Gemini generation error:", error);
    // Fallback
    return {
      parts: ["我", "把", "福字", "贴", "在门上了"],
      translation: "I pasted the 'Fu' character on the door.",
      scrambledParts: [
        { id: "1", text: "把", color: "bg-red-100 border-red-300 text-red-800" },
        { id: "2", text: "在门上了", color: "bg-cyan-100 border-cyan-300 text-cyan-800" },
        { id: "3", text: "我", color: "bg-stone-100 border-stone-300 text-stone-800" },
        { id: "4", text: "贴", color: "bg-emerald-100 border-emerald-300 text-emerald-800" },
        { id: "5", text: "福字", color: "bg-amber-100 border-amber-300 text-amber-800" },
      ],
      visualData: {
        objectEmoji: "🧧",
        targetEmoji: "🚪",
        targetPosition: "door"
      }
    };
  }
};

export const generateEvaluation = async (score: number, total: number): Promise<string> => {
  const prompt = `
    You are a supportive Chinese teacher giving a final report card to a student who just finished the "New Year's Eve Cleaning" (Ba Sentence) challenge.
    Score: ${score}/${total}.
    Write a short, encouraging review (in Chinese, ~80 words).
    Output plain text.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
    });
    return response.text || "除夕大扫除结束啦！你做得非常棒！";
  } catch (error) {
    return "Great effort on the cleaning challenge!";
  }
};
