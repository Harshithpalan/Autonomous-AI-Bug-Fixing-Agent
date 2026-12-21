# AutoFix AI — Autonomous AI Bug-Fixing Agent

An interactive web application that simulates and runs a 5-stage autonomous bug-fixing pipeline (**Triage → Analyze → Patch → Verify → PR Ready**) with real-time execution traces, static AST/pattern diagnostics, line-by-line unified diffs, and in-browser before/after test verification.

## Features

- **5-Stage Autonomous Pipeline**: Streams real-time agent phase status, timing metrics, and structured execution logs.
- **Zero-Config Built-in Engine + Optional Gemini 2.5 Flash**: Works out-of-the-box locally using deterministic static analysis & patch synthesis, with optional Gemini API key support in Engine Settings.
- **Interactive Patch Diff Viewer**: Line-numbered `+`/`-` diff view with one-click **Apply Patch**, **Copy Code**, and **Export**.
- **Live In-Browser Test Verification**: Executes JavaScript unit test assertions before and after applying the synthesized patch to prove the fix.
- **Multi-Language Bug Scenarios**: Includes realistic presets for JavaScript, TypeScript, Python, and SQL (off-by-one pagination, unhandled `JSON.parse`, async race conditions, mutable default arguments, and SQL injection).
- **Auto-Generated Pull Request Summary**: Produces a ready-to-copy Markdown PR title and description.

## Tech Stack

- React 19 + TypeScript
- Vite 8
- Tailwind CSS v4
- Lucide React Icons

## Getting Started

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```
