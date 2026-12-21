import { ArrowRight, CheckCircle2, XCircle } from 'lucide-react'
import type { TestCaseResult } from '../types/agent'

interface TestResultsPanelProps {
  results: TestCaseResult[]
}

export function TestResultsPanel({ results }: TestResultsPanelProps) {
  const passedAfter = results.filter((r) => r.afterStatus === 'pass').length
  const passedBefore = results.filter((r) => r.beforeStatus === 'pass').length

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/70 overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-4 py-2.5">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
          Automated Verification Suite
        </span>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-rose-400 font-mono">
            Before: {passedBefore}/{results.length}
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-slate-600" />
          <span className="text-emerald-400 font-mono font-semibold">
            After: {passedAfter}/{results.length}
          </span>
        </div>
      </div>

      <div className="divide-y divide-slate-800/70">
        {results.map((tc, idx) => (
          <div key={idx} className="flex flex-col gap-1 px-4 py-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {tc.afterStatus === 'pass' ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                ) : (
                  <XCircle className="h-4 w-4 text-rose-400 shrink-0" />
                )}
                <span className="font-medium text-slate-200 truncate">{tc.name}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                    tc.beforeStatus === 'fail'
                      ? 'bg-rose-500/15 text-rose-300'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  was {tc.beforeStatus.toUpperCase()}
                </span>
                <span className="font-mono text-[11px] text-slate-500">{tc.durationMs}ms</span>
              </div>
            </div>
            {tc.beforeError && (
              <div className="pl-6 font-mono text-[11px] text-rose-400/80 truncate">
                Before error: {tc.beforeError}
              </div>
            )}
            {tc.afterError && (
              <div className="pl-6 font-mono text-[11px] text-amber-400">
                After error: {tc.afterError}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
