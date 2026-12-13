import React, { useState, useEffect, useMemo } from "react";
import {
  Users, Layers, ShieldCheck, BookOpen, Video, Timer, Calculator,
  Brain, CheckCircle2, Play, Pause, RotateCcw, AlertTriangle,
  MessageSquare, X, Send
} from "lucide-react";
import data from "./scioly2027.json";

const TABS = [
  { id: "rules", label: "1. 2026–2027 Rules", icon: ShieldCheck },
  { id: "tiers", label: "2. Tiered Modules", icon: BookOpen },
  { id: "media", label: "3. Video & Khan Hub", icon: Video },
  { id: "station", label: "4. Timed Work Station", icon: Timer },
  { id: "sim", label: "5. Simulators", icon: Calculator },
  { id: "hot", label: "6. HOT Drills", icon: Brain },
];

export default function App() {
  const [division, setDivision] = useState("Division_A");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [activeTier, setActiveTier] = useState("Tier I");
  const [activeTab, setActiveTab] = useState("rules");
  const [completedCheckpoints, setCompletedCheckpoints] = useState({});
  const [openSolutions, setOpenSolutions] = useState({});

  const divisionTeams = data.teams.filter((t) => t.division === division);
  const allStudents = divisionTeams.flatMap((team) =>
    team.students.map((s) => ({ ...s, teamName: team.name }))
  );

  const visibleEvents = useMemo(() => {
    const divEvents = data.events.filter((e) => e.division === division);
    if (!selectedStudent) return divEvents;
    return divEvents.filter((e) => selectedStudent.events.includes(e.id));
  }, [division, selectedStudent]);

  const [selectedEventId, setSelectedEventId] = useState("A15");
  const activeEvent =
    visibleEvents.find((e) => e.id === selectedEventId) || visibleEvents[0];

  // WorkStation Timer & WIDI Linter
  const isWidi = activeEvent?.title.toLowerCase().includes("write it");
  const defaultSeconds = isWidi ? (activeEvent?.division === "Division_A" ? 1200 : 1500) : 3000;
  const [secondsLeft, setSecondsLeft] = useState(defaultSeconds);
  const [running, setRunning] = useState(false);
  const [writerText, setWriterText] = useState("");
  const [rubricChecks, setRubricChecks] = useState({
    size: false, color: false, location: false, orientation: false, connection: false,
  });

  useEffect(() => {
    setSecondsLeft(defaultSeconds);
    setRunning(false);
  }, [activeEvent?.id, defaultSeconds]);

  useEffect(() => {
    if (!running || secondsLeft <= 0) return;
    const interval = setInterval(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearInterval(interval);
  }, [running, secondsLeft]);

  const hasProhibitedSymbols = /(->|<-|=>|\|---|\+--|\[\s*\]|\(\s*\)|[↑↓←→↔])/.test(writerText);
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  // Simulators State
  const [mass, setMass] = useState(12.5);
  const [load, setLoad] = useState(15000);
  const [cdBonus, setCdBonus] = useState(true);
  const [q1Seconds, setQ1Seconds] = useState(240);
  const [q1Errors, setQ1Errors] = useState(0);
  const [ffCorrect, setFfCorrect] = useState(20);

  const boomScore = mass > 0 ? ((load + (cdBonus ? 5000 : 0)) / mass).toFixed(2) : "0.00";
  const codeBonus = q1Seconds >= 600 || q1Errors > 2 ? 0 : q1Errors === 2 ? 600 - q1Seconds : 2 * (600 - q1Seconds);

  // CoachBot State
  const [coachOpen, setCoachOpen] = useState(false);
  const [coachInput, setCoachInput] = useState("");
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    if (!activeEvent) return;
    setMessages([
      {
        role: "assistant",
        text: `Ready for ${activeEvent.title} (${division.replace("_", " ")}) — ${activeTier}. Ask a 2026–2027 rule check or request a practice question.`,
      },
    ]);
  }, [activeEvent?.id, division, activeTier, activeEvent?.title]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!coachInput.trim() || !activeEvent) return;
    const prompt = coachInput;
    setMessages((prev) => [...prev, { role: "user", text: prompt }]);
    setCoachInput("");

    try {
      const res = await fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          context: {
            division,
            eventId: activeEvent.id,
            eventTitle: activeEvent.title,
            rules2027: activeEvent.rules2027,
            activeTier,
          },
        }),
      });
      const replyData = await res.json();
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: replyData.reply || replyData.error || "No response returned." },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: `[Offline Rule Check] ${activeEvent.title}: Eye Protection = ${activeEvent.rules2027.eyeProtection}, Calculator = ${activeEvent.rules2027.calculator}, Notes = ${activeEvent.rules2027.notesAllowed}.`,
        },
      ]);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="sticky top-0 z-30 bg-slate-900 text-white border-b border-slate-700 px-6 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Layers className="w-6 h-6 text-amber-400" />
          <span className="font-bold text-lg tracking-tight">SciOly 2026–2027 Command Center</span>
        </div>

        <div className="flex bg-slate-800 p-1 rounded-lg border border-slate-700">
          {["Division_A", "Division_B"].map((divKey) => (
            <button
              key={divKey}
              onClick={() => { setDivision(divKey); setSelectedStudent(null); }}
              className={`px-4 py-1.5 rounded-md text-sm font-semibold transition ${
                division === divKey ? "bg-amber-500 text-slate-950" : "text-slate-300 hover:text-white"
              }`}
            >
              {divKey === "Division_A" ? "Division A (FESO)" : "Division B (National)"}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-slate-400" />
          <select
            value={selectedStudent ? selectedStudent.name : ""}
            onChange={(e) => setSelectedStudent(allStudents.find((s) => s.name === e.target.value) || null)}
            className="bg-slate-800 border border-slate-700 text-sm rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-amber-400"
          >
            <option value="">All Events (Roster Lookup)</option>
            {allStudents.map((student) => (
              <option key={student.name} value={student.name}>
                {student.name} — {student.teamName} {student.isCaptain ? "(Captain)" : ""}
              </option>
            ))}
          </select>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-4 gap-6">
        <aside className="space-y-4">
          {selectedStudent && (
            <div className="p-4 bg-amber-50 border border-amber-300 rounded-xl">
              <div className="text-xs font-bold uppercase text-amber-800">Active Roster</div>
              <div className="font-bold text-slate-900">{selectedStudent.name}</div>
              <div className="text-xs text-slate-600">{selectedStudent.teamName}</div>
            </div>
          )}

          <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-1 max-h-[75vh] overflow-y-auto">
            <div className="px-3 py-1 text-xs font-bold uppercase text-slate-400">
              {selectedStudent ? "Assigned Events" : `Division Events (${visibleEvents.length})`}
            </div>
            {visibleEvents.map((ev) => (
              <button
                key={ev.id}
                onClick={() => setSelectedEventId(ev.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium flex justify-between items-center gap-2 ${
                  activeEvent?.id === ev.id ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                <span className="truncate"><strong className="mr-2">{ev.id}</strong>{ev.title}</span>
                {selectedStudent?.tiers?.[ev.id] && (
                  <span className="shrink-0 text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-700 font-bold">
                    {selectedStudent.tiers[ev.id].split(" ").slice(0, 2).join(" ")}
                  </span>
                )}
              </button>
            ))}
          </div>
        </aside>

        <section className="lg:col-span-3">
          {activeEvent && (
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="bg-slate-50 px-6 py-5 border-b border-slate-200 flex flex-wrap justify-between items-center gap-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-600">
                    {activeEvent.id} • {activeEvent.category}
                  </span>
                  <h1 className="text-2xl font-bold text-slate-900">{activeEvent.title}</h1>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-slate-500">Study Tier:</span>
                  {["Tier I", "Tier II", "Tier III"].map((tier) => (
                    <button
                      key={tier}
                      onClick={() => setActiveTier(tier)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                        activeTier === tier ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-600 border-slate-300"
                      }`}
                    >
                      {tier}
                    </button>
                  ))}
                </div>
              </div>

              <nav className="flex overflow-x-auto border-b border-slate-200 bg-slate-100/60 px-4">
                {TABS.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => setActiveTab(id)}
                    className={`flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition ${
                      activeTab === id ? "border-amber-500 text-slate-900 bg-white" : "border-transparent text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {label}
                  </button>
                ))}
              </nav>

              <div className="p-6">
                {activeTab === "rules" && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[
                      ["Impound Status", activeEvent.rules2027.impound ? "REQUIRED Before Competition" : "No Impound"],
                      ["Eye Protection", activeEvent.rules2027.eyeProtection],
                      ["Calculator Class", activeEvent.rules2027.calculator],
                      ["Notes / Reference", activeEvent.rules2027.notesAllowed],
                      ["Event Timing", activeEvent.rules2027.timing],
                      ["Primary Tiebreaker", activeEvent.rules2027.tiebreaker],
                    ].map(([label, val]) => (
                      <div key={label} className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                        <div className="text-xs text-slate-500 uppercase font-semibold">{label}</div>
                        <div className="text-base font-bold text-slate-900 mt-1">{val}</div>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === "tiers" && (
                  <div className="space-y-6">
                    {["Tier I", "Tier II", "Tier III"].map((tierName) => (
                      <div key={tierName} className="border border-slate-200 rounded-lg p-4">
                        <h3 className="font-bold text-slate-900 mb-3">
                          {tierName} — {tierName === "Tier I" ? "Foundational / Invitational" : tierName === "Tier II" ? "Regional Competition" : "State & National Championship"}
                        </h3>
                        <ul className="space-y-2">
                          {(activeEvent.tiers?.[tierName] || []).map((item, idx) => {
                            const key = `${activeEvent.id}-${tierName}-${idx}`;
                            return (
                              <li
                                key={key}
                                onClick={() => setCompletedCheckpoints((p) => ({ ...p, [key]: !p[key] }))}
                                className="flex items-center gap-3 p-2 rounded hover:bg-slate-50 cursor-pointer"
                              >
                                <CheckCircle2 className={`w-5 h-5 ${completedCheckpoints[key] ? "text-emerald-600" : "text-slate-300"}`} />
                                <span className={completedCheckpoints[key] ? "line-through text-slate-400" : "text-slate-800"}>{item}</span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === "media" && (
                  <div className="space-y-6">
                    {activeEvent.youtubePlaylistId && (
                      <div>
                        <h3 className="font-bold text-slate-900 mb-2">Event Video Curriculum</h3>
                        <div className="aspect-video w-full max-w-3xl rounded-lg overflow-hidden border border-slate-200">
                          <iframe
                            className="w-full h-full"
                            src={`https://www.youtube.com/embed/videoseries?list=${activeEvent.youtubePlaylistId}`}
                            title={`${activeEvent.title} Playlist`}
                            allowFullScreen
                          />
                        </div>
                        {activeEvent.episodes && (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {activeEvent.episodes.map((ep) => (
                              <span key={ep.title} className="px-3 py-1 bg-slate-100 rounded-full text-xs font-medium text-slate-700">
                                {ep.title} ({ep.timestamp})
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                    <div>
                      <h3 className="font-bold text-slate-900 mb-2">Khan Academy Prerequisite Practice</h3>
                      <div className="grid gap-3 max-w-2xl">
                        {(activeEvent.khanAcademy || []).map((ka) => (
                          <a
                            key={ka.topic}
                            href={ka.url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex items-center justify-between p-4 rounded-lg border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50 transition"
                          >
                            <span className="font-semibold text-emerald-950">{ka.topic}</span>
                            <span className="text-xs font-bold text-emerald-700">Launch Practice →</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === "station" && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between p-4 bg-slate-900 text-white rounded-xl">
                      <div>
                        <div className="text-xs uppercase text-slate-400">Tournament Station Clock</div>
                        <div className="text-4xl font-mono font-bold text-amber-400">{mins}:{secs}</div>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => setRunning(!running)} className="flex items-center gap-1.5 px-4 py-2 bg-amber-500 text-slate-950 font-semibold rounded-lg">
                          {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                          {running ? "Pause" : "Start"}
                        </button>
                        <button onClick={() => { setRunning(false); setSecondsLeft(defaultSeconds); }} className="flex items-center gap-1.5 px-4 py-2 bg-slate-800 text-white rounded-lg">
                          <RotateCcw className="w-4 h-4" /> Reset
                        </button>
                      </div>
                    </div>

                    {isWidi && (
                      <div className="grid md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-sm font-bold text-slate-800 mb-2">Writer Station (Text-Only Linter Active)</label>
                          {hasProhibitedSymbols && (
                            <div className="mb-2 p-3 rounded-lg bg-red-50 border border-red-300 text-red-800 text-xs flex items-center gap-2">
                              <AlertTriangle className="w-4 h-4 shrink-0" />
                              Prohibited symbol/ASCII diagram detected! Remove arrows or box sketches.
                            </div>
                          )}
                          <textarea
                            rows={10}
                            value={writerText}
                            onChange={(e) => setWriterText(e.target.value)}
                            placeholder="Write clear step-by-step build instructions using words and numbers only..."
                            className="w-full p-3 border border-slate-300 rounded-lg text-sm font-mono focus:outline-none focus:border-amber-500"
                          />
                        </div>
                        <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                          <h4 className="font-bold text-slate-900 mb-3">Doer 5-Point Piece Grading Rubric</h4>
                          {Object.keys(rubricChecks).map((criterion) => (
                            <label key={criterion} className="flex items-center gap-2 py-1.5 text-sm capitalize cursor-pointer">
                              <input
                                type="checkbox"
                                checked={rubricChecks[criterion]}
                                onChange={() => setRubricChecks((p) => ({ ...p, [criterion]: !p[criterion] }))}
                                className="rounded text-amber-500"
                              />
                              1 pt — Correct {criterion}
                            </label>
                          ))}
                          <div className="mt-4 pt-3 border-t border-slate-200 font-bold text-slate-900">
                            Piece Score: {Object.values(rubricChecks).filter(Boolean).length} / 5 pts
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === "sim" && (
                  <div className="space-y-6">
                    {activeEvent.id === "B02" && (
                      <div className="p-5 border border-slate-200 rounded-xl bg-slate-50 max-w-xl space-y-4">
                        <h3 className="font-bold text-slate-900">Boomilever B (2026–2027) Efficiency Simulator</h3>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600">Device Mass (g): {mass} g</label>
                          <input type="range" min="5" max="35" step="0.1" value={mass} onChange={(e) => setMass(Number(e.target.value))} className="w-full" />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600">Load Held (g): {load.toLocaleString()} g</label>
                          <input type="range" min="1000" max="15000" step="250" value={load} onChange={(e) => setLoad(Number(e.target.value))} className="w-full" />
                        </div>
                        <label className="flex items-center gap-2 text-sm font-medium">
                          <input type="checkbox" checked={cdBonus} onChange={(e) => setCdBonus(e.target.checked)} />
                          20 cm Contact Depth Line Achieved (+5,000 g Bonus)
                        </label>
                        <div className="p-4 bg-slate-900 text-amber-400 rounded-lg font-mono text-xl font-bold">
                          Total Efficiency Score: {boomScore}
                        </div>
                      </div>
                    )}

                    {activeEvent.id === "B05" && (
                      <div className="p-5 border border-slate-200 rounded-xl bg-slate-50 max-w-xl space-y-4">
                        <h3 className="font-bold text-slate-900">Codebusters B Timed Q1 Bonus Calculator</h3>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600">Solve Time (seconds): {q1Seconds}s</label>
                          <input type="range" min="30" max="600" step="5" value={q1Seconds} onChange={(e) => setQ1Seconds(Number(e.target.value))} className="w-full" />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600">Letter Errors: {q1Errors}</label>
                          <input type="number" min="0" max="10" value={q1Errors} onChange={(e) => setQ1Errors(Number(e.target.value))} className="border border-slate-300 rounded px-3 py-1 text-sm w-24" />
                        </div>
                        <div className="p-4 bg-slate-900 text-amber-400 rounded-lg font-mono text-xl font-bold">
                          Timed Bonus Points: +{codeBonus} pts
                        </div>
                      </div>
                    )}

                    {activeEvent.id === "A07" && (
                      <div className="p-5 border border-slate-200 rounded-xl bg-slate-50 max-w-xl space-y-4">
                        <h3 className="font-bold text-slate-900">Fast Facts A (5x5 Grid) Round Estimator</h3>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600">Completed Cells (out of 25): {ffCorrect}</label>
                          <input type="range" min="0" max="25" value={ffCorrect} onChange={(e) => setFfCorrect(Number(e.target.value))} className="w-full" />
                        </div>
                        <div className="p-4 bg-slate-900 text-amber-400 rounded-lg font-mono text-xl font-bold">
                          Estimated Round Score: ~{Math.round(10 * Math.pow(ffCorrect / 5, 2))} pts
                        </div>
                      </div>
                    )}

                    {activeEvent.id !== "B02" && activeEvent.id !== "B05" && activeEvent.id !== "A07" && (
                      <p className="text-sm text-slate-600">
                        Interactive scoring simulators are active on Boomilever (B02), Codebusters (B05), and Fast Facts (A07). Use Tab 4 for tournament station timers on all events.
                      </p>
                    )}
                  </div>
                )}

                {activeTab === "hot" && (
                  <div className="space-y-4">
                    {(activeEvent.hotDrills || []).map((drill, idx) => (
                      <div key={idx} className="p-5 rounded-lg border border-slate-200 bg-slate-50">
                        <p className="font-semibold text-slate-900 mb-3">{drill.question}</p>
                        <button
                          onClick={() => setOpenSolutions((p) => ({ ...p, [idx]: !p[idx] }))}
                          className="text-xs font-bold text-amber-700 hover:underline"
                        >
                          {openSolutions[idx] ? "Hide Worked Solution" : "Reveal Worked Solution"}
                        </button>
                        {openSolutions[idx] && (
                          <div className="mt-3 p-3 bg-white rounded border border-slate-200 text-sm text-slate-700">
                            {drill.solution}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </main>

      {activeEvent && (
        <div className="fixed bottom-5 right-5 z-40">
          {!coachOpen ? (
            <button
              onClick={() => setCoachOpen(true)}
              className="flex items-center gap-2 bg-slate-900 text-white px-4 py-3 rounded-full shadow-lg border border-amber-400 hover:bg-slate-800"
            >
              <MessageSquare className="w-5 h-5 text-amber-400" />
              <span className="text-sm font-semibold">AI Rule & Study Coach</span>
            </button>
          ) : (
            <div className="w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
              <div className="bg-slate-900 text-white px-4 py-3 flex justify-between items-center">
                <div>
                  <div className="text-sm font-bold">SciOly AI Coach</div>
                  <div className="text-xs text-amber-400">{activeEvent.title} • {activeTier}</div>
                </div>
                <button onClick={() => setCoachOpen(false)}>
                  <X className="w-5 h-5 text-slate-400 hover:text-white" />
                </button>
              </div>
              <div className="p-4 h-72 overflow-y-auto space-y-3 text-sm bg-slate-50">
                {messages.map((m, i) => (
                  <div
                    key={i}
                    className={`p-3 rounded-xl whitespace-pre-wrap ${
                      m.role === "user" ? "bg-amber-500 text-slate-950 ml-8 font-medium" : "bg-white border border-slate-200 text-slate-800 mr-8"
                    }`}
                  >
                    {m.text}
                  </div>
                ))}
              </div>
              <form onSubmit={sendMessage} className="p-2 border-t border-slate-200 flex gap-2 bg-white">
                <input
                  value={coachInput}
                  onChange={(e) => setCoachInput(e.target.value)}
                  placeholder="Ask a rule or quiz question..."
                  className="flex-1 text-sm px-3 py-2 border border-slate-200 rounded-lg focus:outline-none"
                />
                <button type="submit" className="p-2 bg-slate-900 text-white rounded-lg">
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
