
import { NextRequest, NextResponse } from "next/server";
import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import { GoogleGenAI } from "@google/genai";

// Simple in-memory rate limit (per instance): 20 req/min/IP. For production scale use Upstash/Vercel KV.
const hits = new Map<string, number[]>();
function rateLimited(req: Request): boolean {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 60000);
  arr.push(now); hits.set(ip, arr);
  return arr.length > 20;
}


const AtelierState = Annotation.Root({
  brief: Annotation<string>(),
  format: Annotation<string>(),
  audience: Annotation<string>(),
  budget: Annotation<string>(),
  tone: Annotation<string>(),
  simulateFailure: Annotation<boolean>(),
  plan: Annotation<string>(),
  research: Annotation<string>(),
  script: Annotation<string>(),
  visual: Annotation<string>(),
  production: Annotation<string>(),
  judgeScore: Annotation<number>(),
  judgeFeedback: Annotation<string>(),
  revisions: Annotation<number>(),
  finalBrief: Annotation<string>(),
  warnings: Annotation<string[]>({
    reducer: (current, update) => current.concat(update),
    default: () => [],
  }),
  events: Annotation<string[]>({
    reducer: (current, update) => current.concat(update),
    default: () => [],
  }),
});

type State = typeof AtelierState.State;

function getAi() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is missing");
  }
  return new GoogleGenAI({ apiKey: apiKey });
}

async function callGemini(system: string, prompt: string) {
  const ai = getAi();
  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents: prompt,
    config: {
      systemInstruction: system,
      temperature: 0.65,
    },
  });
  return (response.text || "").trim();
}

function briefContext(state: State) {
  return [
    "Creative brief: " + state.brief,
    "Format: " + state.format,
    "Audience: " + state.audience,
    "Budget: " + state.budget,
    "Tone: " + state.tone,
    "",
    "Planner output:",
    state.plan || "Not created yet.",
  ].join("\n");
}

async function plannerNode(state: State) {
  const plan = await callGemini(
    "You are the Planner in Agent Atelier, a multi-agent creative studio. Be practical, specific and concise. Use markdown headings and bullets.",
    [
      "Break this creative brief into a production plan.",
      "Include: objective, audience insight to investigate, creative angle, deliverables, constraints, and exact tasks for Researcher, Scriptwriter, Visual Director and Producer.",
      "",
      "Brief: " + state.brief,
      "Format: " + state.format,
      "Audience: " + state.audience,
      "Budget: " + state.budget,
      "Tone: " + state.tone,
    ].join("\n")
  );

  return {
    plan: plan,
    events: ["Planner created the production plan"],
  };
}

function fallbackFor(label: string) {
  if (label === "Producer") {
    return [
      "## Producer fallback plan",
      "- Keep the shoot to one location and natural light.",
      "- Use props already available at home or in the studio.",
      "- Reserve most of the budget for one hero prop, transport and food.",
      "- Confirm brand claims, music rights and disclosure before publishing.",
      "- Shoot vertical, capture clean audio, and keep one backup take for every scene.",
    ].join("\n");
  }

  return "## " + label + " fallback\n- Keep the idea simple, specific and audience-first.\n- Prioritise a strong opening hook and one clear call to action.";
}

function makeWorker(
  key: "research" | "script" | "visual" | "production",
  label: string,
  instruction: string
) {
  return async function workerNode(state: State) {
    try {
      if (state.simulateFailure && key === "production") {
        throw new Error("Simulated Producer failure");
      }

      const output = await callGemini(
        "You are the " +
          label +
          " in Agent Atelier. Work only on your specialist area. Be specific, practical and concise. Use markdown headings and bullets. Do not invent statistics, prices or brand claims.",
        instruction + "\n\n" + briefContext(state)
      );

      const result: Record<string, unknown> = {
        events: [label + " finished"],
      };
      result[key] = output;
      return result;
    } catch (error) {
      const result: Record<string, unknown> = {
        warnings: [
          label +
            " failed and used a safe fallback: " +
            (error instanceof Error ? error.message : "Unknown error"),
        ],
        events: [label + " failed, fallback used"],
      };
      result[key] = fallbackFor(label);
      return result;
    }
  };
}

const researcherNode = makeWorker(
  "research",
  "Researcher",
  "Research the audience, likely pain points, content angles, competitor patterns to avoid, hooks worth testing, and questions the creator should verify. Do not claim live trend data."
);

const scriptwriterNode = makeWorker(
  "script",
  "Scriptwriter",
  "Write the opening hook, scene-by-scene script or content structure, on-screen text, spoken lines where relevant, caption, hashtags and call to action."
);

const visualNode = makeWorker(
  "visual",
  "Visual Director",
  "Create the visual direction: mood, colour palette, wardrobe/makeup where relevant, locations, props, shot list, camera movement, lighting, transitions and editing rhythm."
);

const producerNode = makeWorker(
  "production",
  "Producer",
  "Create the production plan: realistic budget split, schedule, props, people needed, risks, brand-safety checks, permissions, music/disclosure checks and backup plan."
);

function cleanJson(text: string) {
  let cleaned = text.trim();

  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "");
  }

  if (cleaned.endsWith("```")) {
    cleaned = cleaned.slice(0, -3);
  }

  return cleaned.trim();
}

function allWorkerOutput(state: State) {
  return [
    "Planner:\n" + state.plan,
    "Researcher:\n" + state.research,
    "Scriptwriter:\n" + state.script,
    "Visual Director:\n" + state.visual,
    "Producer:\n" + state.production,
    state.finalBrief ? "Current revised brief:\n" + state.finalBrief : "",
  ].join("\n\n---\n\n");
}

async function judgeNode(state: State) {
  const raw = await callGemini(
    "You are the Judge in Agent Atelier. Be honest and specific. Return only valid JSON with keys score, verdict, strengths and fixes. Score must be a number from 1 to 10. Strengths and fixes must be arrays of short strings.",
    [
      "Judge this creative production plan for audience fit, hook strength, visual clarity, feasibility, budget realism, brand safety and originality.",
      "A score of 8 or above means it is ready to produce. Below 8 means it needs one revision.",
      "",
      briefContext(state),
      "",
      allWorkerOutput(state),
    ].join("\n")
  );

  let score = 7;
  let feedback = raw;

  try {
    const parsed = JSON.parse(cleanJson(raw));
    score = Math.max(1, Math.min(10, Number(parsed.score) || 7));
    feedback = [
      "Verdict: " + String(parsed.verdict || "Needs review"),
      "",
      "Strengths:",
      Array.isArray(parsed.strengths)
        ? parsed.strengths.map((item: string) => "- " + item).join("\n")
        : "- Clear creative direction",
      "",
      "Fixes:",
      Array.isArray(parsed.fixes)
        ? parsed.fixes.map((item: string) => "- " + item).join("\n")
        : "- Tighten the hook and production plan",
    ].join("\n");
  } catch {
    feedback = raw || "The Judge could not format feedback, so the plan will be revised once.";
  }

  return {
    judgeScore: score,
    judgeFeedback: feedback,
    events: ["Judge scored the plan " + score + "/10"],
  };
}

async function reviseNode(state: State) {
  const revised = await callGemini(
    "You are the Creative Director in Agent Atelier. Revise the plan using the Judge feedback. Keep what works, fix what does not, and produce one clear production brief in markdown.",
    [
      briefContext(state),
      "",
      allWorkerOutput(state),
      "",
      "Judge score: " + state.judgeScore + "/10",
      "Judge feedback:",
      state.judgeFeedback,
      "",
      "Write the revised production brief with: concept, hook, audience, script/structure, visual direction, shot list, budget, schedule, caption, risks and final checklist.",
    ].join("\n")
  );

  return {
    finalBrief: revised,
    revisions: (state.revisions || 0) + 1,
    events: ["Revision round completed"],
  };
}

async function finalizerNode(state: State) {
  if (state.finalBrief) {
    return {
      events: ["Final production brief ready"],
    };
  }

  const finalBrief = await callGemini(
    "You are the Creative Director in Agent Atelier. Combine the specialist outputs into one polished, production-ready brief in markdown. Remove repetition and contradictions.",
    [
      briefContext(state),
      "",
      allWorkerOutput(state),
      "",
      "Judge score: " + state.judgeScore + "/10",
      "Judge feedback:",
      state.judgeFeedback,
      "",
      "Write the final production brief with: concept, hook, audience, script/structure, visual direction, shot list, budget, schedule, caption, risks and final checklist.",
    ].join("\n")
  );

  return {
    finalBrief: finalBrief,
    events: ["Final production brief ready"],
  };
}

function routeAfterJudge(state: State) {
  if (state.judgeScore < 8 && (state.revisions || 0) < 1) {
    return "revise";
  }
  return "finalizer";
}

const graph = new StateGraph(AtelierState)
  .addNode("planner", plannerNode)
  .addNode("researcher", researcherNode)
  .addNode("scriptwriter", scriptwriterNode)
  .addNode("visualDirector", visualNode)
  .addNode("producer", producerNode)
  .addNode("judge", judgeNode)
  .addNode("revise", reviseNode)
  .addNode("finalizer", finalizerNode)
  .addEdge(START, "planner")
  .addEdge("planner", "researcher")
  .addEdge("planner", "scriptwriter")
  .addEdge("planner", "visualDirector")
  .addEdge("planner", "producer")
  .addEdge(["researcher", "scriptwriter", "visualDirector", "producer"], "judge")
  .addConditionalEdges("judge", routeAfterJudge, {
    revise: "revise",
    finalizer: "finalizer",
  })
  .addEdge("revise", "judge")
  .addEdge("finalizer", END)
  .compile();

export async function POST(request: NextRequest) {
  if (rateLimited(request)) return new Response(JSON.stringify({ error: "Too many requests. Slow down and try again in a minute." }), { status: 429, headers: { "Content-Type": "application/json" } });
  try {
    const body = await request.json();
    const brief = String(body.brief || "").trim();

    if (!brief) {
      return NextResponse.json(
        { error: "Please write a creative brief first." },
        { status: 400 }
      );
    }

    const result = await graph.invoke({
      brief: brief,
      format: String(body.format || "Instagram Reel"),
      audience: String(body.audience || "General audience"),
      budget: String(body.budget || "Flexible"),
      tone: String(body.tone || "Premium and warm"),
      simulateFailure: Boolean(body.simulateFailure),
      plan: "",
      research: "",
      script: "",
      visual: "",
      production: "",
      judgeScore: 0,
      judgeFeedback: "",
      revisions: 0,
      finalBrief: "",
      warnings: [],
      events: [],
    });

    return NextResponse.json({
      plan: result.plan,
      research: result.research,
      script: result.script,
      visual: result.visual,
      production: result.production,
      judgeScore: result.judgeScore,
      judgeFeedback: result.judgeFeedback,
      revisions: result.revisions,
      finalBrief: result.finalBrief,
      warnings: result.warnings,
      events: result.events,
    });
  } catch (error) {
    console.error("Agent Atelier error", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "The creative crew hit a problem. Please try again.",
      },
      { status: 500 }
    );
  }
}
