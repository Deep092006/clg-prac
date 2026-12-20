# Phase 6 — AI Resume Builder Agent

## Locks (Deep, 20 Dec 2026)
1. Agent style: B — free conversation agent (LLM decides next question; section checklist inside prompt).
2. Framework: LangChain createAgent core + tools (Deep lock 20 Dec 10:19 IST: 'use langchain as core and in that use ollama as model'). Model: ChatOllama native — cloud via baseUrl https://ollama.com + API key header, local default. No Mem0.
3. Memory: LangGraph Postgres checkpointer (Neon) + resume draft tables in our DB.
4. Model: Groq free tier primary (gpt-oss-120b, Deep lock 20 Dec 10:27 IST; Ollama Cloud needs credits — 402 verified), Gemini Flash-Lite fallback via modelFallbackMiddleware when GEMINI_API_KEY present. Ollama local/cloud kept in env-switch. Real Groq interview verified 20 Dec (Hinglish in, polished bullets out, ~4.5s/turn).
5. UI: left chat, right live resume; student can edit sections directly. Editor: TipTap (open source). PDF: @react-pdf/renderer.
6. Guardrails: agent never invents facts (asks for numbers instead); form-style direct edit always available.

## Steps
- 6.1 Backend agent: draft tables, LangChain createAgent + tools, start/message/get/patch APIs. DONE 20 Dec (tests 5/5, real Groq curl verified).
- 6.2 PDF: DONE 20 Dec — pdfmake (JSON docDefinition), 3 templates (classic/modern/compact), ATS rules (single column, standard headings, selectable text verified via unpdf extract), PDF sets active resume.
- 6.3 UI: DONE 20 Dec — /student/resume-builder split screen, chat left, live editable resume right (click-to-edit bullets, add/remove lines), template switcher, Download PDF. Screenshots verified desktop+mobile+live chat.
- 6.4 Polish: prod deploy (Vercel env GROQ_API_KEY + LLM_PROVIDER=groq), Gemini fallback key, streaming replies.

## Later in Phase 6
- Prepare hub, AI Import Agent (reuses lib/llm.ts).
