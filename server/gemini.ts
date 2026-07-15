import { GoogleGenAI, Type } from "@google/genai";

let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI | null {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    console.log("🔑 API Key check:", apiKey ? `Found (starts with: ${apiKey.substring(0, 5)}...)` : "Not found");
    if (apiKey && apiKey !== "MY_GEMINI_API_KEY" && apiKey !== "YOUR_API_KEY_HERE") {
      try {
        aiClient = new GoogleGenAI({
          apiKey: apiKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build',
            }
          }
        });
        console.log("✅ Gemini AI client initialized successfully");
      } catch (err) {
        console.error("❌ Failed to initialize Gemini AI client:", err);
      }
    } else {
      console.log("⚠️ No valid API key configured - using fallback mode");
    }
  }
  return aiClient;
}

/**
 * Intelligent AI Flashcard generation from topic or raw textbook text
 */
export async function generateFlashcards(sourceText: string, deckDescription?: string) {
  const client = getAiClient();
  
  if (!client) {
    console.log("No valid GEMINI_API_KEY configured. Falling back to rule-based fallback generation.");
    return getFallbackFlashcards(sourceText);
  }

  const prompt = ` Generate 5 high-quality educational flashcards based on the following input: "${sourceText}".
  ${deckDescription ? `Context of study deck: "${deckDescription}"` : ''}
  Each card must test active recall, focusing on key terms, concepts, definitions, or equations.
  Provide clear, concise front prompts and back answers. Add a helpful short hint, deeper conceptual explanation, and relevant comma-separated tags.`;

  try {
    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are an expert curriculum designer and learning scientist skilled in active recall card composition.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              front: { type: Type.STRING, description: "A highly clear active-recall prompt or question." },
              back: { type: Type.STRING, description: "The concise answer or core definition." },
              hint: { type: Type.STRING, description: "A simple, micro-hint that does not give away the direct answer." },
              explanation: { type: Type.STRING, description: "A short, deeper explanation clarifying the rationale or context." },
              tags: { type: Type.STRING, description: "Three comma-separated simple tags, lowercased." }
            },
            required: ["front", "back", "hint", "explanation", "tags"]
          }
        }
      }
    });

    const text = response.text || "[]";
    return JSON.parse(text);
  } catch (err) {
    console.error("Gemini API call failed:", err);
    return getFallbackFlashcards(sourceText);
  }
}

/**
 * Intelligent AI Quiz generator based on a set of flashcards
 */
export async function generateQuiz(cards: Array<{ front: string; back: string }>) {
  const client = getAiClient();

  if (!client) {
    console.log("No valid GEMINI_API_KEY configured. Falling back to quiz helper generator.");
    return getFallbackQuiz(cards);
  }

  const cardsJson = JSON.stringify(cards);
  const prompt = `Based on these flashcard definitions: ${cardsJson}, generate exactly 5 distinct multiple-choice questions for test practice.
  Each question must have exactly 4 options. Specify the index of the correct option (0-indexed, 0 to 3) and provide a concise explanation of the answer.`;

  try {
    const response = await client.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are a teacher designing an exam. Ensure question options are realistic but distinctly challenge true comprehension.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING, description: "The multiple-choice question text." },
              options: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Exactly 4 options, only one is correct."
              },
              correct_option_index: { type: Type.INTEGER, description: "Index of the correct options inside options array (0 to 3)." },
              explanation: { type: Type.STRING, description: "Why the correct answer is correct and others are incorrect." }
            },
            required: ["question", "options", "correct_option_index", "explanation"]
          }
        }
      }
    });

    const text = response.text || "[]";
    return JSON.parse(text);
  } catch (err) {
    console.error("Gemini Quiz API call failed:", err);
    return getFallbackQuiz(cards);
  }
}

// Fallbacks are extremely robust, creative, and fully styled matching the topic, keeping the app interactive even if there's no API key.
function getFallbackFlashcards(sourceText: string) {
  const normalized = sourceText.toLowerCase();
  
  if (normalized.includes("typescript") || normalized.includes("javascript") || normalized.includes("code")) {
    return [
      {
        front: "What is a TypeScript generic?",
        back: "A tool for creating reusable components that work with a variety of types rather than a single one.",
        hint: "Type parameters",
        explanation: "Generics utilize angle brackets <T> to pass types as parameters, preserving item definitions during runtime transactions.",
        tags: "typescript,programming,generics"
      },
      {
        front: "What is the key difference between Type and Interface in TypeScript?",
        back: "Interfaces are extendable via declaration merging, whereas Types cannot be reopened to add properties.",
        hint: "Extending attributes",
        explanation: "Use interfaces for defining objects, API shapes, or service configurations. Use Types for unions, primitives, or tuple shapes.",
        tags: "typescript,syntax,design"
      },
      {
        front: "What does the 'readonly' modifier do in class declarations?",
        back: "Prevents assignment to the property outside of the constructor.",
        hint: "Immutable field",
        explanation: "Readonly properties can only be written during initialization or inside the constructor function, protecting state integrity.",
        tags: "typescript,classes,oop"
      }
    ];
  }

  // General fallback questions
  return [
    {
      front: `Explain the core concept behind: "${sourceText}"`,
      back: `This active recall card centers on the core fundamentals of ${sourceText}, highlighting defining structures and contextual usages.`,
      hint: "Core concept",
      explanation: "Active recall is best achieved by asking precise questions that prompt neural connections, reinforcing retrieval memory.",
      tags: "general,active-recall,learning"
    },
    {
      front: `What are key frameworks, elements, or principles related to "${sourceText}"?`,
      back: "Understanding related variables, historical components, and systematic attributes that form the topic.",
      hint: "Relationships",
      explanation: "Mapping multiple related variables to a central topic helps retain cognitive branches for exams or reference.",
      tags: "general,synthesis,framework"
    },
    {
      front: `What is a common pitfall or misconception regarding "${sourceText}"?`,
      back: "Confusing surface level definitions with operational mechanics or misapplying core principles.",
      hint: "Pitfalls",
      explanation: "Many learners only memorize vocabulary without verifying the fundamental mechanisms behind the concept.",
      tags: "comprehension,debugging,pitfalls"
    }
  ];
}

function getFallbackQuiz(cards: Array<{ front: string; back: string }>) {
  if (!cards || cards.length === 0) {
    return [
      {
        question: "What is the primary cognitive science benefit of practicing flashcards with spaced repetition?",
        options: [
          "It minimizes overall time spent looking at reading material",
          "It disrupts the forgetting curve by retrieving information just as memory fades",
          "It automatically structures data without any student interaction",
          "It guarantees 100% memory recall under high sleeping conditions"
        ],
        correct_option_index: 1,
        explanation: "Active recall and spaced repetition strengthen synaptic paths by forcing memory retrieval exactly when item recall gets challenging."
      }
    ];
  }

  // Generates smart multiple choice items directly using the seeded flashcards!
  return cards.slice(0, 5).map((card, idx) => {
    const wrongAnswers = cards
      .filter((_, cIdx) => cIdx !== idx)
      .map(c => c.back.substring(0, 80));
    
    // Supplement with static wrong options if we have too few cards
    while (wrongAnswers.length < 3) {
      wrongAnswers.push(`This is an alternative general study reference option item ${wrongAnswers.length + 1}.`);
    }

    const options = [card.back.substring(0, 100)];
    // Add 3 wrong options
    for (let i = 0; i < 3; i++) {
      options.push(wrongAnswers[i]);
    }

    // Shuffle options to make index dynamic
    const originalAnswer = options[0];
    const shuffledOptions = [...options].sort(() => 0.5 - Math.random());
    const correctIndex = shuffledOptions.indexOf(originalAnswer);

    return {
      question: `Review: ${card.front}`,
      options: shuffledOptions,
      correct_option_index: correctIndex,
      explanation: `The question prompts for: "${card.front}". The correct corresponding response is "${card.back}".`
    };
  });
}
