// chat model: ollama everywhere, cloud or local, fake for tests
import { ChatOllama } from "@langchain/ollama";
import { ChatGroq } from "@langchain/groq";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { fakeModel } from "langchain";
import { AIMessage } from "@langchain/core/messages";
import type { BaseChatModel } from "@langchain/core/language_models/chat_models";

// provider from env: ollama-cloud, ollama-local, fake
export function getChatModel(): BaseChatModel {

  const provider = process.env.LLM_PROVIDER ?? "ollama-local";
  const modelName = process.env.LLM_MODEL ?? "gpt-oss:20b";

  // tests and curl runs use a scripted fake, no key needed
  if (provider === "fake") {

    return fakeModel()
      .respond(
        new AIMessage(
          "Hi! I will help you build your resume. First, tell me about one project you built — what did it do?",
        ),
      )
      .respondWithTools([
        {
          name: "save_bullets",
          args: {
            section_type: "PROJECTS",
            title: "Projects",
            bullets: ["Built a campus placement platform with Express and React"],
          },
        },
      ])
      .respond(new AIMessage("Saved your project. What skills did you use in it?"));
  }

  // groq: free tier, fast open models
  if (provider === "groq") {

    return new ChatGroq({
      model: process.env.LLM_MODEL ?? "openai/gpt-oss-120b",
      apiKey: process.env.GROQ_API_KEY,
    });
  }

  // gemini: free tier from ai studio
  if (provider === "gemini") {

    return new ChatGoogleGenerativeAI({
      model: process.env.LLM_MODEL ?? "gemini-3.5-flash-lite",
      apiKey: process.env.GEMINI_API_KEY,
    });
  }

  // ollama cloud: same chatollama, hosted endpoint plus api key header
  if (provider === "ollama-cloud") {

    return new ChatOllama({
      model: modelName,
      baseUrl: "https://ollama.com",
      headers: { Authorization: `Bearer ${process.env.OLLAMA_API_KEY}` },
    });
  }

  // default: local ollama on this machine
  return new ChatOllama({ model: modelName });
}
