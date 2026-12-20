# Phase 6 — AI Resume Builder Agent

## Locks (Deep, 20 Dec 2026)
1. Agent style: B — free conversation agent (LLM decides next question; section checklist inside prompt).
2. Framework: LangChain createAgent core + tools (Deep lock 20 Dec 10:19 IST: 'use langchain as core and in that use ollama as model'). Model: ChatOllama native — cloud via baseUrl https://ollama.com + API key header, local default. No Mem0.
3. Memory: LangGraph Postgres checkpointer (Neon) + resume draft tables in our DB.
4. Model: env-switch — Ollama local (dev) / Ollama Cloud API / Gemini (prod). Key via secure vault, never chat.
5. UI: left chat, right live resume; student can edit sections directly. Editor: TipTap (open source). PDF: @react-pdf/renderer.
6. Guardrails: agent never invents facts (asks for numbers instead); form-style direct edit always available.

## Steps
- 6.1 Backend agent: draft tables, LangGraph graph + tools, start/message/get/patch APIs, fake-model tests. (this step)
- 6.2 PDF: generate PDF from draft, set as active resume, download.
- 6.3 UI: split screen — chat left, live editable resume right (TipTap), finish + download.
- 6.4 Polish: templates (2), real Ollama Cloud test, prod deploy.

## Later in Phase 6
- Prepare hub, AI Import Agent (reuses lib/llm.ts).
