import { Check, Copy, Download, Sparkles } from 'lucide-react'
import { useState } from 'react'
import type { DiffLine } from '../types/agent'

interface DiffViewerProps {
  diffLines: DiffLine[]
  fixedCode: string
  linesAdded: number
  linesRemoved: number
  onApplyPatch: () => void
  patchApplied: boolean
}

export function DiffViewer({
  diffLines,
  fixedCode,
  linesAdded,
  linesRemoved,
  onApplyPatch,
  patchApplied,
}: DiffViewerProps) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(fixedCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  const handleDownload = () => {
    const blob = new Blob([fixedCode], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'patched-code.txt'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex flex-col rounded-xl border border-slate-800 bg-slate-900/80 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Generated Patch Diff
          </span>
          <div className="flex items-center gap-1.5 text-xs font-mono">
            <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-emerald-400">
              +{linesAdded}
            </span>
            <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-rose-400">
              -{linesRemoved}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy Code'}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </button>
          <button
            type="button"
            onClick={onApplyPatch}
            disabled={patchApplied}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-default transition-colors cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {patchApplied ? 'Applied to Editor' : 'Apply Patch'}
          </button>
        </div>
      </div>

      <div className="max-h-96 overflow-auto font-mono text-xs leading-5">
        {diffLines.map((line, idx) => {
          const bgClass =
            line.type === 'added'
              ? 'bg-emerald-500/10 text-emerald-200'
              : line.type === 'removed'
                ? 'bg-rose-500/10 text-rose-200'
                : 'text-slate-300 hover:bg-slate-800/40'

          const marker = line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' '
          const markerColor =
            line.type === 'added'
              ? 'text-emerald-400'
              : line.type === 'removed'
                ? 'text-rose-400'
                : 'text-slate-600'

          return (
            <div key={idx} className={`flex px-2 py-0.5 ${bgClass}`}>
              <span className="w-8 shrink-0 select-none text-right pr-2 text-slate-600">
                {line.oldLineNumber ?? ''}
              </span>
              <span className="w-8 shrink-0 select-none text-right pr-2 text-slate-600 border-r border-slate-800/80">
                {line.newLineNumber ?? ''}
              </span>
              <span className={`w-5 shrink-0 select-none text-center font-bold ${markerColor}`}>
                {marker}
              </span>
              <span className="whitespace-pre">{line.content}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
