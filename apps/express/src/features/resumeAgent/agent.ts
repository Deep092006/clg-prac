// resume interview agent: langgraph controls the flow, tools write the draft
import {
  StateGraph,
  Annotation,
  messagesStateReducer,
  START,
  END,
  MemorySaver,
} from "@langchain/langgraph";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { PostgresSaver } from "@langchain/langgraph-checkpoint-postgres";
import { SystemMessage } from "@langchain/core/messages";
import type { BaseMessage } from "@langchain/core/messages";
import type { BaseChatModel } from "@langchain/core/language_models/chat_models";
import { eq, asc } from "drizzle-orm";
import db from "../../db/index.js";
import {
  resumeSections,
  studentProfiles,
  users,
} from "../../db/schema/index.js";
import { getChatModel } from "../../lib/llm.js";
import { resumeTools } from "./tools.js";

const AgentState = Annotation.Root({
  messages: Annotation<BaseMessage[]>({
    reducer: messagesStateReducer,
    default: () => [],
  }),
});

// the interviewer rules, rebuilt every turn with live draft state
async function buildSystemPrompt(draftId: string, studentId: string) {

  const studentRows = await db
    .select()
    .from(users)
    .where(eq(users.id, studentId));

  const profileRows = await db
    .select()
    .from(studentProfiles)
    .where(eq(studentProfiles.userId, studentId));

  const sections = await db
    .select()
    .from(resumeSections)
    .where(eq(resumeSections.draftId, draftId))
    .orderBy(asc(resumeSections.sortOrder));

  const sectionLines = sections.map((s) => {

    const bullets = (s.bullets as string[]).join(" | ");
    return `- ${s.type} (${s.done ? "done" : "open"}): ${bullets}`;
  });

  return [
    "You are a friendly resume interviewer for a college student in India.",
    "Your job: interview the student and build their resume section by section.",
    "",
    "Sections to cover: SUMMARY, PROJECTS, SKILLS, EXPERIENCE, ACHIEVEMENTS, EDUCATION.",
    "Ask ONE question at a time. Keep language simple; the student may reply in Hinglish.",
    "After the student shares facts, call save_bullets with polished bullets (action verb + result).",
    "Never invent facts, numbers, or experience. If a number is missing, ask for it.",
    "When a section has enough, call mark_section_done and move to the next open section.",
    "When all sections are done, call finish_resume and congratulate the student.",
    "",
    `Student name: ${studentRows[0]?.fullName ?? "unknown"}`,
    `CGPA: ${profileRows[0]?.cgpa ?? "not filled"}`,
    "",
    "Current draft sections:",
    sectionLines.length > 0 ? sectionLines.join("\n") : "(none yet)",
  ].join("\n");
}

// build the graph; tests pass a fake model and memory checkpointer
export function buildResumeGraph(model: BaseChatModel, checkpointer: any) {

  const modelWithTools = model.bindTools!(resumeTools);

  // agent node: think, maybe call tools, or ask the next question
  async function agentNode(state: typeof AgentState.State, config: any) {

    const systemPrompt = await buildSystemPrompt(
      config.configurable.draftId,
      config.configurable.studentId,
    );

    const response = await modelWithTools.invoke([
      new SystemMessage(systemPrompt),
      ...state.messages,
    ]);

    return { messages: [response] };
  }

  // after the agent: tools if it asked for them, else wait for the student
  function routeAfterAgent(state: typeof AgentState.State) {

    const last = state.messages[state.messages.length - 1] as any;

    if (last?.tool_calls?.length > 0) {
      return "tools";
    }

    return END;
  }

  const graph = new StateGraph(AgentState)
    .addNode("agent", agentNode)
    .addNode("tools", new ToolNode(resumeTools))
    .addEdge(START, "agent")
    .addConditionalEdges("agent", routeAfterAgent)
    .addEdge("tools", "agent");

  return graph.compile({ checkpointer });
}

let cachedGraph: ReturnType<typeof buildResumeGraph> | null = null;
let checkpointerReady = false;

// production graph: postgres checkpointer on neon, model from env
export async function getResumeGraph() {

  if (cachedGraph) {
    return cachedGraph;
  }

  if (process.env.CHECKPOINTER === "memory") {

    cachedGraph = buildResumeGraph(getChatModel(), new MemorySaver());
    return cachedGraph;
  }

  const checkpointer = PostgresSaver.fromConnString(process.env.DATABASE_URL!);

  if (!checkpointerReady) {
    await checkpointer.setup();
    checkpointerReady = true;
  }

  cachedGraph = buildResumeGraph(getChatModel(), checkpointer);
  return cachedGraph;
}
