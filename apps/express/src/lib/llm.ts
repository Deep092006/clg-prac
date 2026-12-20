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
  if (provider === "fake" && process.env.LLM_FAKE_SCRIPT === "study-plan") {

    return fakeModel()
      .respondWithTools([
        {
          name: "save_plan",
          args: {
            title: "Test 3-day plan",
            days: [
              {
                day_number: 1,
                focus: "DSA basics",
                tasks: [
                  { title: "Arrays practice", resource_id: null, minutes: 45 },
                  { title: "Aptitude warmup", resource_id: null, minutes: 30 },
                ],
              },
              {
                day_number: 2,
                focus: "SQL day",
                tasks: [
                  { title: "SQL joins practice", resource_id: null, minutes: 45 },
                ],
              },
              {
                day_number: 3,
                focus: "Revision and HR prep",
                tasks: [
                  { title: "Revise weak topics", resource_id: null, minutes: 30 },
                ],
              },
            ],
          },
        },
      ])
      .respond(new AIMessage("Your 3-day plan is ready. Day 1 starts with DSA basics."))
      .respondWithTools([
        {
          name: "replace_day",
          args: {
            day_number: 2,
            focus: "Light day - rest and revision",
            tasks: [
              { title: "SQL joins practice", resource_id: null, minutes: 20 },
            ],
          },
        },
      ])
      .respond(
        new AIMessage(
          "Day 2 is now a **light revision day** (resource 01a2921b-77f8-70f4-b3ad-7aee6a871c90).",
        ),
      );
  }

  if (provider === "fake" && process.env.LLM_FAKE_SCRIPT === "mock-busy") {

    // interviewer down: every model call fails like a rate limit
    return fakeModel().alwaysThrow(new Error("429 rate limit"));
  }

  if (provider === "fake" && process.env.LLM_FAKE_SCRIPT === "ats-busy") {

    // model replies but never saves a report: the ai-busy path
    return fakeModel().respond(
      new AIMessage("I cannot analyse this resume right now."),
    );
  }

  if (provider === "fake" && process.env.LLM_FAKE_SCRIPT === "mock-interview") {

    return fakeModel()
      .respond(
        new AIMessage(
          "Hello! Good to meet you. Let us start. Tell me about yourself and the project you are most proud of.",
        ),
      )
      .respond(
        new AIMessage(
          "Good start. Now a technical one: how does a database index make queries faster?",
        ),
      )
      .respondWithTools([
        {
          name: "finish_interview",
          args: {
            overallBand: "OKAY",
            summary:
              "A decent first mock. Project explanation was clear, database depth needs work.",
            perQuestion: [
              {
                question: "Tell me about yourself and your proudest project",
                yourAnswerSummary: "Introduced himself and explained the placement platform",
                feedback: "Clear structure. Add one result number to make it stronger.",
                betterAnswer:
                  "I am a final-year CSE student. I built a campus placement platform used by [your example] students, where I handled the backend with Express and PostgreSQL.",
              },
              {
                question: "How does a database index make queries faster?",
                yourAnswerSummary: "Said indexes help search faster",
                feedback: "Direction was right, but the B-tree idea was missing.",
                betterAnswer:
                  "An index is like a book index. The database keeps a B-tree of the column values, so it finds matching rows in a few steps instead of scanning the whole table.",
              },
            ],
            strengths: ["Clear project explanation", "Honest answers"],
            weakAreas: ["SQL indexes", "System design basics"],
            communicationNotes: [
              "Answers were short but complete. Try adding one example per answer.",
            ],
            nextSteps: [
              "Practise SQL index questions",
              "Prepare one project story with numbers",
            ],
          },
        },
      ])
      .respond(new AIMessage("That is the end of our mock interview. Your feedback report is ready below. Good effort!"));
  }

  if (provider === "fake" && process.env.LLM_FAKE_SCRIPT === "ats-checker") {

    return fakeModel()
      .respondWithTools([
        {
          name: "save_report",
          args: {
            verdict: "Decent fresher resume. Projects are relevant but bullets lack results.",
            topFixes: [
              "Add numbers to project bullets",
              "Add the missing SQL skill evidence",
              "Move skills above education",
            ],
            weakBullets: [
              {
                original: "Worked on backend of placement platform",
                better: "Built Express and PostgreSQL backend for a campus placement platform used by [add number] students",
                why: "Action verb plus stack plus scale placeholder",
              },
            ],
            missingKeywords: ["REST APIs", "SQL"],
            roleFitNotes: ["Backend role fit is good", "No testing keywords found"],
          },
        },
      ])
      .respond(new AIMessage("Report ready."));
  }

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
