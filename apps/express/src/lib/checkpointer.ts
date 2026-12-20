// agent chat memory: postgres on neon in production, memory saver in tests
import { MemorySaver } from "@langchain/langgraph";
import { PostgresSaver } from "@langchain/langgraph-checkpoint-postgres";
import { Pool } from "pg";

let cachedCheckpointer: any = null;
let checkpointerReady = false;

export async function getCheckpointer() {

  if (cachedCheckpointer) {
    return cachedCheckpointer;
  }

  if (process.env.CHECKPOINTER === "memory") {

    cachedCheckpointer = new MemorySaver();
    return cachedCheckpointer;
  }

  // neon needs ssl; strip sslmode from the url so our ssl option wins
  const dbUrl = new URL(process.env.DATABASE_URL!);
  dbUrl.searchParams.delete("sslmode");

  const pool = new Pool({
    connectionString: dbUrl.toString(),
    ssl: { rejectUnauthorized: false },
  });

  const checkpointer = new PostgresSaver(pool);

  if (!checkpointerReady) {
    await checkpointer.setup();
    checkpointerReady = true;
  }

  cachedCheckpointer = checkpointer;
  return cachedCheckpointer;
}

// chat history lives in the checkpoint, read it back for the ui
export async function getThreadMessages(threadId: string) {

  const checkpointer = await getCheckpointer();

  const tuple = await checkpointer.getTuple({
    configurable: { thread_id: threadId },
  });

  const messages = tuple?.checkpoint?.channel_values?.messages ?? [];

  return messages
    .filter((m: any) => m.getType() === "human" || m.getType() === "ai")
    // tool-calling turns are internal, the next reply explains them
    .filter((m: any) => !(m.tool_calls?.length > 0))
    .map((m: any) => ({
      role: m.getType() === "human" ? "student" : "agent",
      text: typeof m.content === "string" ? m.content : "",
    }))
    .filter((m: any) => m.text !== "");
}
