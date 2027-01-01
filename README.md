# Agent Atelier — One Brief. A Whole Creative Crew.

Agent Atelier is a LangGraph multi-agent creative studio presented as a dark navy journal. Give it one creative brief and a visible AI crew turns it into a production-ready plan.

A Planner breaks the brief into tasks. Researcher, Scriptwriter, Visual Director and Producer agents then work in parallel. A Judge scores the result out of 10 and automatically sends it back for one revision round if the score is below 8.

## Live Demo

[Open Agent Atelier](https://agent-atelier-alpha.vercel.app)

## Design — The Journal

- **Book coverflow:** the six agents are pages in an open book — cream paper spreads with page numbers, peeking side pages, and a centered editorial serif title ("Agent Atelier — 6 Pages") on deep navy.
- **Real page turns:** leaves rotate around the spine in 3D with front/back faces and moving shade, driven by scroll, drag, click, or the circular page controls.
- **Burgundy drawer brief:** commission the crew from a cream keepsake-drawer card on burgundy, with underline-only serif fields and example briefs as tilted prints that fan on hover.
- **Editorial details:** asymmetric layout, oversized section numerals, vertical marginalia, hairline rules, subtle paper grain, custom ring cursor — no glass, no gradient boxes.
- Live agent graph and saved-run archive sit below on navy, de-boxed to hairlines.

## Features

- LangGraph StateGraph with shared typed state
- Planner agent that breaks a brief into specialist tasks
- Four parallel worker agents: Researcher, Scriptwriter, Visual Director, Producer
- Judge agent with structured JSON scoring
- Conditional revision loop when the Judge score is below 8
- Simulated Producer failure with safe fallback handling
- Visible agent states: waiting, working, finished and fallback
- Run timeline showing every graph event
- Final production brief with copy and export actions
- Specialist output sections for every agent
- Saved run archive in browser localStorage
- One-click example briefs: skincare reel, cafe launch and portfolio film

## LangGraph Architecture

```text
START -> Planner -> Researcher / Scriptwriter / Visual Director / Producer (parallel) -> Judge -> END
                                                    ^                                      |
                                                    └──── revision loop if score < 8 ──────┘
```

## Failure Handling

The UI includes a **Simulate a failure** toggle. When enabled, the Producer intentionally fails so the graph can demonstrate fallback state, recovery messaging and a still-usable final plan.

## Tech Stack

- Next.js, React and TypeScript
- LangGraph for agent orchestration
- Gemini through the LangChain Google GenAI integration
- Tailwind CSS
- Vercel deployment

## Run Locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Add your Gemini API key to `.env.local`:

```bash
GOOGLE_API_KEY=your_key_here
```

Then open http://localhost:3000
