export type Language = 'javascript' | 'typescript' | 'python' | 'sql'

export type Severity = 'critical' | 'high' | 'medium' | 'low'

export type AgentPhaseId = 'triage' | 'analyze' | 'patch' | 'verify' | 'pr'

export type PhaseStatus = 'pending' | 'running' | 'completed' | 'failed'

export interface AgentPhaseState {
  id: AgentPhaseId
  label: string
  description: string
  status: PhaseStatus
  durationMs?: number
}

export interface AgentLogEntry {
  id: string
  timestamp: string
  phase: AgentPhaseId
  level: 'info' | 'warn' | 'success' | 'error'
  message: string
  detail?: string
}

export interface DiagnosticIssue {
  id: string
  line: number
  ruleId: string
  severity: Severity
  title: string
  explanation: string
  suggestion: string
}

export interface DiffLine {
  type: 'context' | 'removed' | 'added'
  oldLineNumber?: number
  newLineNumber?: number
  content: string
}

export interface TestCaseResult {
  name: string
  beforeStatus: 'pass' | 'fail'
  afterStatus: 'pass' | 'fail'
  durationMs: number
  beforeError?: string
  afterError?: string
}

export interface BugPreset {
  id: string
  title: string
  language: Language
  severity: Severity
  category: string
  issueDescription: string
  stackTrace: string
  buggyCode: string
  /** Optional executable JS test cases (function body receiving the evaluated module exports) */
  executableTests?: {
    name: string
    run: string
  }[]
}

export interface FixResult {
  mode: 'built-in-engine' | 'gemini-api'
  issueSummary: string
  rootCause: string
  confidence: number
  fixedCode: string
  diffLines: DiffLine[]
  diagnostics: DiagnosticIssue[]
  testResults: TestCaseResult[]
  prTitle: string
  prBody: string
  linesAdded: number
  linesRemoved: number
  executionTimeMs: number
}

export interface RunHistoryItem {
  id: string
  timestamp: string
  title: string
  language: Language
  confidence: number
  passedTests: number
  totalTests: number
  buggyCode: string
  issueDescription: string
  result: FixResult
}
