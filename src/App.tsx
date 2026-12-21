import {
  AlertTriangle,
  Bot,
  Bug,
  Check,
  Code2,
  Copy,
  FileCode2,
  GitPullRequest,
  History,
  Play,
  RotateCcw,
  Settings,
  ShieldAlert,
  Sparkles,
  Zap,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { DiffViewer } from './components/DiffViewer'
import { PipelineTracker } from './components/PipelineTracker'
import { SettingsModal } from './components/SettingsModal'
import { TestResultsPanel } from './components/TestResultsPanel'
import { BUG_PRESETS } from './data/presets'
import { runAutonomousBugFixAgent } from './engine/analyzer'
import type {
  AgentLogEntry,
  AgentPhaseId,
  AgentPhaseState,
  FixResult,
  Language,
  RunHistoryItem,
} from './types/agent'

const INITIAL_PHASES: AgentPhaseState[] = [
  { id: 'triage', label: '1. Triage', description: 'Parse trace & scope', status: 'pending' },
  { id: 'analyze', label: '2. Analyze', description: 'Static & AST scan', status: 'pending' },
  { id: 'patch', label: '3. Patch', description: 'Synthesize minimal fix', status: 'pending' },
  { id: 'verify', label: '4. Verify', description: 'Run before/after tests', status: 'pending' },
  { id: 'pr', label: '5. PR Ready', description: 'Draft PR & diff', status: 'pending' },
]

type ResultTab = 'diff' | 'tests' | 'diagnostics' | 'pr'

export function App() {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(BUG_PRESETS[0].id)
  const [language, setLanguage] = useState<Language>(BUG_PRESETS[0].language)
  const [issueDescription, setIssueDescription] = useState<string>(BUG_PRESETS[0].issueDescription)
  const [stackTrace, setStackTrace] = useState<string>(BUG_PRESETS[0].stackTrace)
  const [code, setCode] = useState<string>(BUG_PRESETS[0].buggyCode)

  const [phases, setPhases] = useState<AgentPhaseState[]>(INITIAL_PHASES)
  const [logs, setLogs] = useState<AgentLogEntry[]>([])
  const [isRunning, setIsRunning] = useState(false)
  const [result, setResult] = useState<FixResult | null>(null)
  const [activeTab, setActiveTab] = useState<ResultTab>('diff')
  const [patchApplied, setPatchApplied] = useState(false)
  const [prCopied, setPrCopied] = useState(false)

  const [history, setHistory] = useState<RunHistoryItem[]>([])
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [geminiApiKey, setGeminiApiKey] = useState<string>(() => {
    try {
      return localStorage.getItem('autofix_gemini_key') || ''
    } catch {
      return ''
    }
  })

  const currentPreset = useMemo(
    () => BUG_PRESETS.find((p) => p.id === selectedPresetId),
    [selectedPresetId]
  )

  const handleSelectPreset = (presetId: string) => {
    const preset = BUG_PRESETS.find((p) => p.id === presetId)
    if (!preset) return
    setSelectedPresetId(preset.id)
    setLanguage(preset.language)
    setIssueDescription(preset.issueDescription)
    setStackTrace(preset.stackTrace)
    setCode(preset.buggyCode)
    setResult(null)
    setLogs([])
    setPhases(INITIAL_PHASES)
    setPatchApplied(false)
  }

  const handleClearCustom = () => {
    setSelectedPresetId('custom')
    setIssueDescription('')
    setStackTrace('')
    setCode('// Paste your buggy code here...\n')
    setResult(null)
    setLogs([])
    setPhases(INITIAL_PHASES)
    setPatchApplied(false)
  }

  const handleSaveApiKey = (key: string) => {
    setGeminiApiKey(key)
    try {
      if (key) localStorage.setItem('autofix_gemini_key', key)
      else localStorage.removeItem('autofix_gemini_key')
    } catch {
      // ignore storage errors
    }
  }

  const handleRunAgent = async () => {
    if (!code.trim() || isRunning) return
    setIsRunning(true)
    setResult(null)
    setLogs([])
    setPatchApplied(false)
    setPhases(INITIAL_PHASES.map((p) => ({ ...p, status: 'pending', durationMs: undefined })))

    const activePreset =
      currentPreset && code.trim() === currentPreset.buggyCode.trim() ? currentPreset : undefined

    try {
      const fixResult = await runAutonomousBugFixAgent({
        code,
        language,
        issueDescription,
        stackTrace,
        preset: activePreset,
        geminiApiKey,
        onPhaseChange: (phaseId: AgentPhaseId, status, durationMs) => {
          setPhases((prev) =>
            prev.map((p) => (p.id === phaseId ? { ...p, status, durationMs } : p))
          )
        },
        onLog: (entry) => {
          setLogs((prev) => [...prev, entry])
        },
      })

      setResult(fixResult)
      setActiveTab('diff')

      const passedTests = fixResult.testResults.filter((t) => t.afterStatus === 'pass').length
      const item: RunHistoryItem = {
        id: `${Date.now()}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        title: activePreset?.title || `${language.toUpperCase()} Custom Fix`,
        language,
        confidence: fixResult.confidence,
        passedTests,
        totalTests: fixResult.testResults.length,
        buggyCode: code,
        issueDescription,
        result: fixResult,
      }
      setHistory((prev) => [item, ...prev].slice(0, 10))
    } finally {
      setIsRunning(false)
    }
  }

  const handleApplyPatch = () => {
    if (!result) return
    setCode(result.fixedCode)
    setPatchApplied(true)
  }

  const handleCopyPr = async () => {
    if (!result) return
    await navigator.clipboard.writeText(`# ${result.prTitle}\n\n${result.prBody}`)
    setPrCopied(true)
    setTimeout(() => setPrCopied(false), 1800)
  }

  const avgConfidence = useMemo(() => {
    if (history.length === 0) return null
    const sum = history.reduce((acc, h) => acc + h.confidence, 0)
    return Math.round(sum / history.length)
  }, [history])

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/20">
              <Bot className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-white">AutoFix AI</h1>
                <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
                  Autonomous Agent
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Triage, root-cause analysis, minimal patch synthesis &amp; test verification
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-4 rounded-xl border border-slate-800 bg-slate-900/70 px-3.5 py-1.5 text-xs">
              <div className="flex items-center gap-1.5 text-slate-300">
                <Zap className="h-3.5 w-3.5 text-amber-400" />
                <span>Engine:</span>
                <span className="font-semibold text-white">
                  {geminiApiKey ? 'Gemini 2.5 Flash' : 'Built-in AST'}
                </span>
              </div>
              <span className="h-3.5 w-px bg-slate-800" />
              <div className="text-slate-400">
                Fixed: <span className="font-semibold text-emerald-400">{history.length}</span>
              </div>
              {avgConfidence !== null && (
                <>
                  <span className="h-3.5 w-px bg-slate-800" />
                  <div className="text-slate-400">
                    Avg Conf: <span className="font-semibold text-indigo-300">{avgConfidence}%</span>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Settings className="h-3.5 w-3.5 text-slate-400" />
              <span className="hidden sm:inline">Engine Settings</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Sidebar: Bug Presets & History */}
          <aside className="lg:col-span-3 space-y-5">
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
                  <Bug className="h-3.5 w-3.5 text-rose-400" />
                  <span>Bug Scenarios</span>
                </div>
                <button
                  type="button"
                  onClick={handleClearCustom}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-400 hover:text-indigo-300 cursor-pointer"
                >
                  <Code2 className="h-3 w-3" />
                  Custom
                </button>
              </div>

              <div className="space-y-2">
                {BUG_PRESETS.map((preset) => {
                  const active = selectedPresetId === preset.id
                  const sevBadge =
                    preset.severity === 'critical'
                      ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/30'

                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset.id)}
                      className={`w-full text-left rounded-lg border p-2.5 transition-all cursor-pointer ${
                        active
                          ? 'border-indigo-500/60 bg-indigo-500/10 shadow-sm'
                          : 'border-slate-800/80 bg-slate-950/50 hover:border-slate-700 hover:bg-slate-900'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-semibold text-slate-100 line-clamp-1">
                          {preset.title}
                        </span>
                      </div>
                      <div className="mt-1.5 flex items-center justify-between text-[10px]">
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono uppercase text-slate-300">
                          {preset.language}
                        </span>
                        <span className={`rounded border px-1.5 py-0.5 uppercase font-semibold ${sevBadge}`}>
                          {preset.severity}
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Run History */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
              <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
                <History className="h-3.5 w-3.5 text-indigo-400" />
                <span>Session History</span>
              </div>

              {history.length === 0 ? (
                <p className="text-xs text-slate-500 py-2">
                  Run the agent on any bug to record verified patches here.
                </p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {history.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setCode(item.buggyCode)
                        setLanguage(item.language)
                        setIssueDescription(item.issueDescription)
                        setResult(item.result)
                        setPatchApplied(false)
                      }}
                      className="w-full text-left rounded-lg border border-slate-800 bg-slate-950/60 p-2.5 hover:border-slate-700 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-200 truncate">{item.title}</span>
                        <span className="text-[10px] text-slate-500 shrink-0 ml-1">
                          {item.timestamp}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[11px]">
                        <span className="text-emerald-400 font-mono">
                          {item.passedTests}/{item.totalTests} tests
                        </span>
                        <span className="text-indigo-300 font-mono">{item.confidence}% conf</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </aside>

          {/* Right Workspace: Editor, Pipeline & Results */}
          <section className="lg:col-span-9 space-y-5">
            {/* Code & Issue Input Card */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <FileCode2 className="h-4 w-4 text-indigo-400" />
                  <span className="text-sm font-semibold text-slate-100">
                    {currentPreset && selectedPresetId !== 'custom'
                      ? currentPreset.title
                      : 'Custom Bug Workspace'}
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as Language)}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-200 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="javascript">JavaScript</option>
                    <option value="typescript">TypeScript</option>
                    <option value="python">Python</option>
                    <option value="sql">SQL / Node</option>
                  </select>

                  {currentPreset && (
                    <button
                      type="button"
                      onClick={() => handleSelectPreset(currentPreset.id)}
                      title="Reset to original buggy code"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-700 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleRunAgent}
                    disabled={isRunning || !code.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    {isRunning ? 'Agent Fixing...' : 'Run Autonomous Fix'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 border-b border-slate-800/80 bg-slate-950/40 p-3.5">
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Issue Description
                  </label>
                  <textarea
                    rows={2}
                    value={issueDescription}
                    onChange={(e) => setIssueDescription(e.target.value)}
                    placeholder="Describe the observed bug or failing behavior..."
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-slate-200 placeholder-slate-600 focus:border-indigo-500 focus:outline-none resize-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
                    Stack Trace / Error Output
                  </label>
                  <textarea
                    rows={2}
                    value={stackTrace}
                    onChange={(e) => setStackTrace(e.target.value)}
                    placeholder="Paste stack trace or error log (optional)..."
                    className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 font-mono text-[11px] text-rose-300/90 placeholder-slate-600 focus:border-indigo-500 focus:outline-none resize-none"
                  />
                </div>
              </div>

              <div className="relative bg-slate-950">
                <textarea
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value)
                    setPatchApplied(false)
                  }}
                  spellCheck={false}
                  rows={11}
                  className="w-full bg-transparent p-4 font-mono text-xs leading-6 text-slate-100 focus:outline-none resize-y"
                />
                <div className="flex items-center justify-between border-t border-slate-800/80 bg-slate-900/50 px-4 py-1.5 text-[11px] text-slate-500">
                  <span>{code.split('\n').length} lines</span>
                  <span>
                    {patchApplied ? (
                      <span className="text-emerald-400 font-medium">Patched code active in editor</span>
                    ) : (
                      'Ready for autonomous analysis'
                    )}
                  </span>
                </div>
              </div>
            </div>

            {/* Agent Pipeline & Execution Logs */}
            <PipelineTracker phases={phases} logs={logs} />

            {/* Fix Results */}
            {result && (
              <div className="space-y-4">
                {/* Summary Banner */}
                <div className="rounded-xl border border-emerald-500/30 bg-gradient-to-r from-emerald-500/10 via-slate-900 to-indigo-500/10 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 max-w-2xl">
                      <div className="flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-emerald-400" />
                        <h3 className="text-sm font-semibold text-white">{result.issueSummary}</h3>
                      </div>
                      <p className="text-xs leading-relaxed text-slate-300">
                        <span className="font-semibold text-slate-200">Root Cause: </span>
                        {result.rootCause}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="rounded-lg border border-slate-700 bg-slate-900/90 px-3 py-1.5 text-center">
                        <div className="text-[10px] uppercase tracking-wider text-slate-400">Confidence</div>
                        <div className="text-sm font-bold text-emerald-400">{result.confidence}%</div>
                      </div>
                      <div className="rounded-lg border border-slate-700 bg-slate-900/90 px-3 py-1.5 text-center">
                        <div className="text-[10px] uppercase tracking-wider text-slate-400">Runtime</div>
                        <div className="text-sm font-bold text-indigo-300">{result.executionTimeMs}ms</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Result Tabs */}
                <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-800 pb-2">
                  {(
                    [
                      { id: 'diff', label: 'Patch Diff' },
                      { id: 'tests', label: `Tests (${result.testResults.filter((t) => t.afterStatus === 'pass').length}/${result.testResults.length})` },
                      { id: 'diagnostics', label: `Diagnostics (${result.diagnostics.length})` },
                      { id: 'pr', label: 'Pull Request' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        activeTab === tab.id
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {activeTab === 'diff' && (
                  <DiffViewer
                    diffLines={result.diffLines}
                    fixedCode={result.fixedCode}
                    linesAdded={result.linesAdded}
                    linesRemoved={result.linesRemoved}
                    onApplyPatch={handleApplyPatch}
                    patchApplied={patchApplied}
                  />
                )}

                {activeTab === 'tests' && <TestResultsPanel results={result.testResults} />}

                {activeTab === 'diagnostics' && (
                  <div className="rounded-xl border border-slate-800 bg-slate-900/70 divide-y divide-slate-800/80">
                    {result.diagnostics.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-400">
                        No static rule violations flagged; patch focused on behavioral &amp; boundary logic.
                      </div>
                    ) : (
                      result.diagnostics.map((d) => (
                        <div key={d.id} className="p-4 space-y-1.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              {d.severity === 'critical' ? (
                                <ShieldAlert className="h-4 w-4 text-rose-400 shrink-0" />
                              ) : (
                                <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
                              )}
                              <span className="font-semibold text-slate-100">{d.title}</span>
                              <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                                Line {d.line}
                              </span>
                            </div>
                            <span className="font-mono text-[10px] text-indigo-300">{d.ruleId}</span>
                          </div>
                          <p className="text-slate-400 pl-6">{d.explanation}</p>
                          <p className="text-emerald-300/90 pl-6">
                            <span className="font-semibold">Fix:</span> {d.suggestion}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {activeTab === 'pr' && (
                  <div className="rounded-xl border border-slate-800 bg-slate-900/70 overflow-hidden">
                    <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-4 py-2.5">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
                        <GitPullRequest className="h-4 w-4 text-emerald-400" />
                        <span>{result.prTitle}</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyPr}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
                      >
                        {prCopied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                        {prCopied ? 'Copied PR' : 'Copy Markdown'}
                      </button>
                    </div>
                    <pre className="p-4 font-mono text-xs leading-6 text-slate-300 whitespace-pre-wrap">
                      {result.prBody}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </main>

      <SettingsModal
        isOpen={settingsOpen}
        apiKey={geminiApiKey}
        onSave={handleSaveApiKey}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  )
}

export default App
