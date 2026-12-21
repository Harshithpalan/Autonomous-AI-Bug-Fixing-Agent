import { KeyRound, X } from 'lucide-react'
import { useState } from 'react'

interface SettingsModalProps {
  isOpen: boolean
  apiKey: string
  onSave: (key: string) => void
  onClose: () => void
}

export function SettingsModal({ isOpen, apiKey, onSave, onClose }: SettingsModalProps) {
  const [draft, setDraft] = useState(apiKey)

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-indigo-400" />
            <h3 className="text-sm font-semibold text-slate-100">Agent Engine Settings</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-xs text-slate-300">
          <p className="leading-relaxed text-slate-400">
            By default, AutoFix AI runs a <strong className="text-slate-200">zero-config built-in static analysis & patch engine</strong> locally in your browser. Optionally, provide a Google Gemini API key to enable LLM-powered reasoning for arbitrary complex code.
          </p>

          <div>
            <label className="block font-medium text-slate-200 mb-1.5">
              Gemini API Key (Optional, stored in browser localStorage)
            </label>
            <input
              type="password"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder-slate-600 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              setDraft('')
              onSave('')
              onClose()
            }}
            className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
          >
            Use Built-in Only
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(draft.trim())
              onClose()
            }}
            className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 cursor-pointer"
          >
            Save Settings
          </button>
        </div>
      </div>
    </div>
  )
}
