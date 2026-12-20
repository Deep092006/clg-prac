// chat model switch: one place decides which provider runs the agents
import { ChatOllama } from "@langchain/ollama";
import { ChatOpenAI } from "@langchain/openai";
import { fakeModel } from "langchain";
import { AIMessage } from "@langchain/core/messages";
import type { BaseChatModel } from "@langchain/core/language_models/chat_models";

// provider comes from env: ollama-cloud, ollama-local, gemini, fake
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

  // ollama cloud speaks the openai api shape
  if (provider === "ollama-cloud") {

    return new ChatOpenAI({
      model: modelName,
      apiKey: process.env.OLLAMA_API_KEY,
      configuration: { baseURL: "https://ollama.com/v1" },
    });
  }

  // gemini also has an openai-compatible endpoint
  if (provider === "gemini") {

    return new ChatOpenAI({
      model: modelName,
      apiKey: process.env.GEMINI_API_KEY,
      configuration: {
        baseURL: "https://generativelanguage.googleapis.com/v1beta/openai/",
      },
    });
  }

  // default: local ollama on this machine
  return new ChatOllama({ model: modelName });
}
