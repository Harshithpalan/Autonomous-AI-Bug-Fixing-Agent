import type { DiffLine } from '../types/agent'

/**
 * Computes a clean line-by-line diff using Longest Common Subsequence (LCS).
 */
export function computeLineDiff(original: string, updated: string): {
  lines: DiffLine[]
  added: number
  removed: number
} {
  const oldLines = original.split('\n')
  const newLines = updated.split('\n')
  const m = oldLines.length
  const n = newLines.length

  // DP table for LCS
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0))
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (oldLines[i] === newLines[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1])
      }
    }
  }

  const lines: DiffLine[] = []
  let i = 0
  let j = 0
  let oldNum = 1
  let newNum = 1
  let added = 0
  let removed = 0

  while (i < m && j < n) {
    if (oldLines[i] === newLines[j]) {
      lines.push({
        type: 'context',
        oldLineNumber: oldNum++,
        newLineNumber: newNum++,
        content: oldLines[i],
      })
      i++
      j++
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      lines.push({
        type: 'removed',
        oldLineNumber: oldNum++,
        content: oldLines[i],
      })
      removed++
      i++
    } else {
      lines.push({
        type: 'added',
        newLineNumber: newNum++,
        content: newLines[j],
      })
      added++
      j++
    }
  }

  while (i < m) {
    lines.push({
      type: 'removed',
      oldLineNumber: oldNum++,
      content: oldLines[i],
    })
    removed++
    i++
  }

  while (j < n) {
    lines.push({
      type: 'added',
      newLineNumber: newNum++,
      content: newLines[j],
    })
    added++
    j++
  }

  return { lines, added, removed }
}
