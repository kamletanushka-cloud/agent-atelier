# 🎨 Agent Atelier — One Brief. A Whole Creative Crew.

Agent Atelier is a LangGraph multi-agent creative studio. Give it one creative brief and a visible AI crew turns it into a production-ready plan.

A Planner breaks the brief into tasks. Researcher, Scriptwriter, Visual Director and Producer agents then work in parallel. A Judge scores the result out of 10 and automatically sends it back for one revision round if the score is below 8.

## 🌐 Live Demo

[Open Agent Atelier](https://agent-atelier-alpha.vercel.app)

## ✨ Features

- LangGraph StateGraph with shared typed state
- Planner agent that breaks a brief into specialist tasks
- Four parallel worker agents:
  - Researcher
  - Scriptwriter
  - Visual Director
  - Producer
- Judge agent with structured JSON scoring
- Conditional revision loop when the Judge score is below 8
- Simulated Producer failure with safe fallback handling
- Visible agent cards with waiting, working, finished and fallback states
- Run timeline showing every graph event
- Final production brief with copy and export actions
- Specialist output sections for every agent
- Saved run archive in browser localStorage
- Sample briefs for skincare, café launch and portfolio film campaigns
- Editorial atelier interface with ivory paper, burgundy, antique gold and sage

## 🧠 LangGraph Architecture

START
  → Planner
  → Researcher ┐
  → Scriptwriter ├─ parallel workers
  → Visual Director ┤
  → Producer ┘
  → Judge
  → Revise if score is below 8
  → Judge again
  → Final production brief
END

The graph uses separate state fields for each specialist output. Warnings and timeline events use append reducers, so parallel workers can safely write events at the same time.

## 🛠️ Tech Stack

- Next.js
- TypeScript
- Tailwind CSS
- LangGraph.js
- LangChain Core
- Google Gemini
- React Markdown
- Browser localStorage
- Vercel

## 📸 Screenshots

![Agent Atelier screenshot 1](screenshots/a1.png)

![Agent Atelier screenshot 2](screenshots/a2.png)

![Agent Atelier screenshot 3](screenshots/a3.png)

![Agent Atelier screenshot 4](screenshots/a4.png)

![Agent Atelier screenshot 5](screenshots/a5.png)

![Agent Atelier screenshot 6](screenshots/a6.png)

![Agent Atelier screenshot 7](screenshots/a7.png)

![Agent Atelier screenshot 8](screenshots/a8.png)

![Agent Atelier screenshot 9](screenshots/a9.png)

![Agent Atelier screenshot 10](screenshots/a10.png)

![Agent Atelier screenshot 11](screenshots/a11.png)

![Agent Atelier screenshot 12](screenshots/a12.png)

![Agent Atelier screenshot 13](screenshots/a13.png)

![Agent Atelier screenshot 14](screenshots/a14.png)

![Agent Atelier screenshot 15](screenshots/a15.png)

## ▶️ Run Locally

Install dependencies:

    npm install

Create a file named .env.local in the project root and add your Gemini API key:

    GEMINI_API_KEY=your_gemini_api_key_here

Start the development server:

    npm run dev

Open the local address shown in the terminal.

## ⚠️ Failure Handling

Turn on **Simulate Producer failure** before running the crew. The Producer node throws a controlled error, the graph catches it, records a warning, uses a safe fallback production plan, and still completes the Judge and final brief.

This demonstrates that one specialist failure does not need to crash the complete multi-agent workflow.

## 🚀 Future Improvements

- Stream each LangGraph node update live to the browser
- Human approval before the revision round
- Persistent run history with a hosted database
- Tool-using Researcher agent
- Image generation for moodboards and storyboards
- Cost and latency tracking for every agent
- Evaluation dataset for Judge scoring quality

## 👩‍💻 Built By

Built by Tanushka Kamle, an aspiring AI engineer and creative technologist from Indore, India.