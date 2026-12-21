import { CheckCircle2, Circle, Loader2, Terminal, XCircle } from 'lucide-react'
import type { AgentLogEntry, AgentPhaseState } from '../types/agent'

interface PipelineTrackerProps {
  phases: AgentPhaseState[]
  logs: AgentLogEntry[]
}

export function PipelineTracker({ phases, logs }: PipelineTrackerProps) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Autonomous Agent Pipeline
        </h2>
        <span className="text-xs text-slate-500">5-Stage Verification Loop</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
        {phases.map((phase) => {
          const isRunning = phase.status === 'running'
          const isDone = phase.status === 'completed'
          const isFailed = phase.status === 'failed'

          return (
            <div
              key={phase.id}
              className={`flex flex-col justify-between rounded-lg border p-2.5 transition-all ${
                isRunning
                  ? 'border-indigo-500/60 bg-indigo-500/10 shadow-sm shadow-indigo-500/10'
                  : isDone
                    ? 'border-emerald-500/30 bg-emerald-500/5'
                    : isFailed
                      ? 'border-rose-500/40 bg-rose-500/10'
                      : 'border-slate-800 bg-slate-950/50'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-xs font-semibold text-slate-200 truncate">{phase.label}</span>
                {isRunning && <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-400 shrink-0" />}
                {isDone && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />}
                {isFailed && <XCircle className="h-3.5 w-3.5 text-rose-400 shrink-0" />}
                {phase.status === 'pending' && <Circle className="h-3.5 w-3.5 text-slate-700 shrink-0" />}
              </div>
              <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                <span className="truncate">{phase.description}</span>
                {phase.durationMs !== undefined && (
                  <span className="ml-1 font-mono text-[10px] text-slate-500">{phase.durationMs}ms</span>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {logs.length > 0 && (
        <div className="mt-1 rounded-lg border border-slate-800 bg-slate-950 p-3">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
            <Terminal className="h-3.5 w-3.5 text-indigo-400" />
            <span>Execution Trace</span>
          </div>
          <div className="max-h-36 overflow-y-auto space-y-1 font-mono text-xs">
            {logs.map((log) => {
              const color =
                log.level === 'success'
                  ? 'text-emerald-400'
                  : log.level === 'warn'
                    ? 'text-amber-400'
                    : log.level === 'error'
                      ? 'text-rose-400'
                      : 'text-slate-300'

              return (
                <div key={log.id} className="flex items-start gap-2 leading-relaxed">
                  <span className="shrink-0 text-slate-600">{log.timestamp}</span>
                  <span className="shrink-0 uppercase text-[10px] px-1.5 py-0.5 rounded bg-slate-900 text-indigo-300 border border-slate-800">
                    {log.phase}
                  </span>
                  <div className="min-w-0 flex-1">
                    <span className={color}>{log.message}</span>
                    {log.detail && (
                      <span className="ml-2 text-slate-500 break-all">— {log.detail}</span>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
