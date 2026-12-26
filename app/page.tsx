"use client";

import { useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";

type AtelierResult = {
  plan: string;
  research: string;
  script: string;
  visual: string;
  production: string;
  judgeScore: number;
  judgeFeedback: string;
  revisions: number;
  finalBrief: string;
  warnings: string[];
  events: string[];
};

type SavedRun = {
  id: string;
  brief: string;
  format: string;
  createdAt: string;
  result: AtelierResult;
};

const samples = [
  {
    label: "Skincare Reel",
    brief:
      "Create a 30-second Instagram Reel for a gentle skincare brand targeting college girls who struggle with dull skin during exam season.",
    format: "Instagram Reel",
    audience: "College girls, 18-24",
    budget: "₹5,000",
    tone: "Premium, warm and relatable",
  },
  {
    label: "Café Launch",
    brief:
      "Plan a launch campaign for a cosy café in Indore that wants students to discover its evening coffee and dessert menu.",
    format: "Instagram campaign",
    audience: "Students and young professionals in Indore",
    budget: "₹15,000",
    tone: "Cosy, aesthetic and playful",
  },
  {
    label: "Portfolio Film",
    brief:
      "Create a 45-second personal portfolio film for a video editor and aspiring AI engineer who wants internship opportunities.",
    format: "Portfolio film",
    audience: "Recruiters and creative teams",
    budget: "₹2,000",
    tone: "Cinematic, confident and artistic",
  },
];

const agents = [
  {
    key: "planner",
    name: "Planner",
    role: "Breaks the brief into tasks",
    icon: "🗂️",
    colour: "#722f37",
  },
  {
    key: "research",
    name: "Researcher",
    role: "Audience and angles",
    icon: "🔎",
    colour: "#8a9a7b",
  },
  {
    key: "script",
    name: "Scriptwriter",
    role: "Hook, script and caption",
    icon: "✍️",
    colour: "#b08d57",
  },
  {
    key: "visual",
    name: "Visual Director",
    role: "Shots, styling and edit",
    icon: "🎬",
    colour: "#9a6a8a",
  },
  {
    key: "production",
    name: "Producer",
    role: "Budget, schedule and risks",
    icon: "🎟️",
    colour: "#5f7f8c",
  },
  {
    key: "judge",
    name: "Judge",
    role: "Scores and requests revisions",
    icon: "⚖️",
    colour: "#4b1f2a",
  },
];

export default function Home() {
  const [brief, setBrief] = useState(samples[0].brief);
  const [format, setFormat] = useState(samples[0].format);
  const [audience, setAudience] = useState(samples[0].audience);
  const [budget, setBudget] = useState(samples[0].budget);
  const [tone, setTone] = useState(samples[0].tone);
  const [simulateFailure, setSimulateFailure] = useState(false);
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState(0);
  const [result, setResult] = useState<AtelierResult | null>(null);
  const [error, setError] = useState("");
  const [savedRuns, setSavedRuns] = useState<SavedRun[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("agent-atelier-runs");
      if (saved) {
        setSavedRuns(JSON.parse(saved));
      }
    } catch {
      setSavedRuns([]);
    }
  }, []);

  const statusFor = useMemo(() => {
    return function getStatus(key: string) {
      if (result) {
        if (key === "production" && result.warnings.length > 0) {
          return "warning";
        }
        return "done";
      }

      if (!running) {
        return "idle";
      }

      if (phase === 0) {
        return key === "planner" ? "running" : "idle";
      }

      if (phase === 1) {
        if (key === "planner") return "done";
        if (key === "judge") return "idle";
        return "running";
      }

      if (phase === 2) {
        return key === "judge" ? "running" : "done";
      }

      return "done";
    };
  }, [phase, result, running]);

  function useSample(sample: (typeof samples)[number]) {
    setBrief(sample.brief);
    setFormat(sample.format);
    setAudience(sample.audience);
    setBudget(sample.budget);
    setTone(sample.tone);
    setResult(null);
    setError("");
  }

  async function runCrew() {
    if (!brief.trim() || running) return;

    setRunning(true);
    setPhase(0);
    setResult(null);
    setError("");
    setCopied(false);

    const timers = [
      window.setTimeout(() => setPhase(1), 2500),
      window.setTimeout(() => setPhase(2), 9000),
      window.setTimeout(() => setPhase(3), 15000),
    ];

    try {
      const response = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          brief: brief,
          format: format,
          audience: audience,
          budget: budget,
          tone: tone,
          simulateFailure: simulateFailure,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "The creative crew could not finish.");
      }

      const completed = data as AtelierResult;
      setResult(completed);
      setPhase(3);

      const savedRun: SavedRun = {
        id: String(Date.now()),
        brief: brief,
        format: format,
        createdAt: new Date().toLocaleString("en-IN"),
        result: completed,
      };

      setSavedRuns((current) => {
        const next = [savedRun].concat(current).slice(0, 8);
        localStorage.setItem("agent-atelier-runs", JSON.stringify(next));
        return next;
      });
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The creative crew hit a problem. Please try again."
      );
    } finally {
      timers.forEach((timer) => window.clearTimeout(timer));
      setRunning(false);
    }
  }

  async function copyBrief() {
    if (!result) return;
    await navigator.clipboard.writeText(result.finalBrief);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  function exportBrief() {
    if (!result) return;
    const blob = new Blob([result.finalBrief], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "agent-atelier-production-brief.txt";
    link.click();
    URL.revokeObjectURL(url);
  }

  function openSavedRun(run: SavedRun) {
    setBrief(run.brief);
    setFormat(run.format);
    setResult(run.result);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function clearSavedRuns() {
    setSavedRuns([]);
    localStorage.removeItem("agent-atelier-runs");
  }
    return (
    <main className="atelier-bg">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-6 md:px-8">
        <div>
          <p className="eyebrow">LangGraph Creative Studio</p>
          <p className="serif text-2xl font-bold text-[#4b1f2a]">Agent Atelier</p>
        </div>
        <p className="script hidden text-3xl text-[#722f37] md:block">
          one brief, a whole creative crew
        </p>
      </header>

      <section className="mx-auto grid max-w-7xl gap-8 px-5 pb-10 pt-4 md:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
        <div>
          <p className="script text-5xl text-[#b08d57] md:text-6xl">welcome to the</p>
          <h1 className="serif mt-1 text-6xl font-extrabold leading-[0.95] text-[#211a17] md:text-8xl">
            Agent
            <span className="block italic text-[#722f37]">Atelier</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-[#5d4c43]">
            Give one creative brief to a LangGraph crew. A Planner assigns the work,
            four specialists run in parallel, and a Judge scores the result before
            requesting a revision if it is not production-ready.
          </p>

          <div className="mt-7 flex flex-wrap gap-2">
            {samples.map((sample) => (
              <button
                key={sample.label}
                type="button"
                onClick={() => useSample(sample)}
                className="chip px-4 py-2 text-sm font-semibold"
              >
                {sample.label}
              </button>
            ))}
          </div>

          <div className="mt-8 grid max-w-2xl grid-cols-3 gap-3 text-center">
            <div className="paper-card px-3 py-4">
              <p className="serif text-3xl font-bold text-[#722f37]">6</p>
              <p className="text-xs font-bold uppercase tracking-widest text-[#5d4c43]">Agents</p>
            </div>
            <div className="paper-card px-3 py-4">
              <p className="serif text-3xl font-bold text-[#722f37]">4</p>
              <p className="text-xs font-bold uppercase tracking-widest text-[#5d4c43]">Parallel</p>
            </div>
            <div className="paper-card px-3 py-4">
              <p className="serif text-3xl font-bold text-[#722f37]">8+</p>
              <p className="text-xs font-bold uppercase tracking-widest text-[#5d4c43]">Judge Pass</p>
            </div>
          </div>
        </div>

        <section className="paper-card tape p-6 md:p-8">
          <p className="eyebrow">Commission the crew</p>
          <h2 className="serif mt-2 text-3xl font-bold">Write the creative brief</h2>

          <label className="mt-6 block text-sm font-bold text-[#4b1f2a]">
            Brief
            <textarea
              value={brief}
              onChange={(event) => setBrief(event.target.value)}
              rows={5}
              className="atelier-input mt-2 resize-none px-4 py-3 leading-7"
              placeholder="Describe the campaign, video, launch or creative project..."
            />
          </label>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-bold text-[#4b1f2a]">
              Format
              <input
                value={format}
                onChange={(event) => setFormat(event.target.value)}
                className="atelier-input mt-2 px-4 py-3"
              />
            </label>
            <label className="block text-sm font-bold text-[#4b1f2a]">
              Audience
              <input
                value={audience}
                onChange={(event) => setAudience(event.target.value)}
                className="atelier-input mt-2 px-4 py-3"
              />
            </label>
            <label className="block text-sm font-bold text-[#4b1f2a]">
              Budget
              <input
                value={budget}
                onChange={(event) => setBudget(event.target.value)}
                className="atelier-input mt-2 px-4 py-3"
              />
            </label>
            <label className="block text-sm font-bold text-[#4b1f2a]">
              Tone
              <input
                value={tone}
                onChange={(event) => setTone(event.target.value)}
                className="atelier-input mt-2 px-4 py-3"
              />
            </label>
          </div>

          <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-2xl border border-[#ddcfba] bg-white/50 p-4">
            <input
              type="checkbox"
              checked={simulateFailure}
              onChange={(event) => setSimulateFailure(event.target.checked)}
              className="mt-1 h-5 w-5 accent-[#722f37]"
            />
            <span>
              <span className="block font-bold text-[#4b1f2a]">Simulate Producer failure</span>
              <span className="mt-1 block text-sm leading-6 text-[#5d4c43]">
                The Producer will fail on purpose. LangGraph should catch it, use a safe
                fallback, warn you, and still finish the brief.
              </span>
            </span>
          </label>

          <button
            type="button"
            onClick={runCrew}
            disabled={running || !brief.trim()}
            className="btn-primary mt-6 w-full px-6 py-4 text-base"
          >
            {running ? "The crew is working..." : "Run the creative crew"}
          </button>

          {error ? (
            <p className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
              {error}
            </p>
          ) : null}
        </section>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-10 md:px-8">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3 crew-head rounded-3xl bg-[#fff7ea] p-6 text-[#211a17]">
          <div>
            <p className="eyebrow">Visible LangGraph</p>
            <h2 className="serif mt-1 text-4xl font-bold text-[#211a17]">Meet the crew</h2>
          </div>
          <p className="script text-3xl text-[#722f37]">
            planner → parallel desks → judge → revision loop
          </p>
        </div>

        <div className="graph-line mb-5 hidden md:block" />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {agents.map((agent) => {
            const status = statusFor(agent.key);
            return (
              <article
                key={agent.key}
                className={
                  "agent-card pin p-6 " +
                  (status === "running"
                    ? "running"
                    : status === "done"
                      ? "done"
                      : status === "warning"
                        ? "warning"
                        : "")
                }
              >
                <div
                  className="flex h-14 w-14 items-center justify-center rounded-full text-2xl"
                  style={{ backgroundColor: agent.colour + "22" }}
                >
                  {agent.icon}
                </div>
                <h3 className="serif mt-5 text-2xl font-bold">{agent.name}</h3>
                <p className="mt-1 text-sm leading-6 text-[#5d4c43]">{agent.role}</p>
                <div className="mt-5 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#5d4c43]">
                  <span className={"status-dot " + status} />
                  {status === "idle"
                    ? "Waiting"
                    : status === "running"
                      ? "Working"
                      : status === "warning"
                        ? "Fallback used"
                        : "Finished"}
                </div>
              </article>
            );
          })}
        </div>
      </section>
            {result ? (
        <section className="mx-auto max-w-7xl px-5 pb-12 md:px-8">
          <div className="grid gap-6 lg:grid-cols-[0.72fr_1.28fr]">
            <aside className="paper-card tape h-fit p-6 md:p-8">
              <p className="eyebrow">Judge’s verdict</p>
              <div className="mt-6 flex items-center gap-5">
                <div
                  className="stamp"
                  style={{
                    color: result.judgeScore >= 8 ? "#5f7355" : "#722f37",
                  }}
                >
                  <span>
                    {result.judgeScore}/10
                    <span className="mt-1 block text-[0.62rem]">
                      {result.judgeScore >= 8 ? "Approved" : "Revised"}
                    </span>
                  </span>
                </div>
                <div>
                  <p className="serif text-2xl font-bold">
                    {result.revisions > 0
                      ? "One revision completed"
                      : "Approved without revision"}
                  </p>
                  <p className="mt-2 text-sm leading-6 text-[#5d4c43]">
                    Scores below 8 automatically return to the Creative Director
                    for one revision round.
                  </p>
                </div>
              </div>

              <div className="atelier-md mt-6 text-sm">
                <ReactMarkdown>{result.judgeFeedback}</ReactMarkdown>
              </div>

              {result.warnings.length > 0 ? (
                <div className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
                  <p className="font-bold">Failure handled safely</p>
                  {result.warnings.map((warning) => (
                    <p key={warning} className="mt-1">
                      {warning}
                    </p>
                  ))}
                </div>
              ) : null}

              <div className="mt-7">
                <p className="eyebrow">Run timeline</p>
                <ol className="mt-4 space-y-3">
                  {result.events.map((event, index) => (
                    <li key={event + index} className="flex gap-3 text-sm">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#722f37] text-xs font-bold text-white">
                        {index + 1}
                      </span>
                      <span className="pt-0.5 text-[#5d4c43]">{event}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </aside>

            <article className="paper-card pin p-6 md:p-9">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="eyebrow">Final production brief</p>
                  <h2 className="serif mt-2 text-4xl font-bold">Ready to create</h2>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={copyBrief} className="btn-soft px-4 py-2 text-sm">
                    {copied ? "Copied" : "Copy"}
                  </button>
                  <button type="button" onClick={exportBrief} className="btn-soft px-4 py-2 text-sm">
                    Export
                  </button>
                </div>
              </div>

              <div className="atelier-md mt-6">
                <ReactMarkdown>{result.finalBrief}</ReactMarkdown>
              </div>
            </article>
          </div>

          <div className="mt-10">
            <p className="eyebrow">Specialist desks</p>
            <h2 className="serif mt-1 text-4xl font-bold">What each agent made</h2>

            <div className="mt-6 grid gap-5 lg:grid-cols-2">
              {[
                ["Planner", result.plan],
                ["Researcher", result.research],
                ["Scriptwriter", result.script],
                ["Visual Director", result.visual],
                ["Producer", result.production],
              ].map(([title, content]) => (
                <details key={title} className="paper-card p-6" open={title === "Planner"}>
                  <summary className="serif cursor-pointer text-2xl font-bold text-[#4b1f2a]">
                    {title}
                  </summary>
                  <div className="atelier-md mt-4 text-sm">
                    <ReactMarkdown>{content}</ReactMarkdown>
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="mx-auto max-w-7xl px-5 pb-14 md:px-8">
        <div className="paper-card p-6 md:p-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Atelier archive</p>
              <h2 className="serif mt-1 text-3xl font-bold">
                Saved runs ({savedRuns.length})
              </h2>
            </div>
            {savedRuns.length > 0 ? (
              <button type="button" onClick={clearSavedRuns} className="btn-soft px-4 py-2 text-sm">
                Clear archive
              </button>
            ) : null}
          </div>

          {savedRuns.length === 0 ? (
            <p className="mt-4 text-[#5d4c43]">
              Your completed production briefs will appear here and stay saved in this browser.
            </p>
          ) : (
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {savedRuns.map((run) => (
                <button
                  key={run.id}
                  type="button"
                  onClick={() => openSavedRun(run)}
                  className="rounded-2xl border border-[#ddcfba] bg-white/55 p-5 text-left transition hover:-translate-y-1 hover:border-[#b08d57]"
                >
                  <span className="text-xs font-bold uppercase tracking-widest text-[#722f37]">
                    {run.format} · Judge {run.result.judgeScore}/10
                  </span>
                  <span className="serif mt-2 block text-xl font-bold leading-snug">
                    {run.brief}
                  </span>
                  <span className="mt-3 block text-sm text-[#5d4c43]">{run.createdAt}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <footer className="border-t border-[#ddcfba] px-5 py-8 text-center">
        <p className="script text-4xl text-[#722f37]">Agent Atelier</p>
        <p className="mt-2 text-sm text-[#5d4c43]">
          Built by Tanushka Kamle · LangGraph · Next.js · TypeScript · Gemini AI
        </p>
      </footer>
    </main>
  );
}