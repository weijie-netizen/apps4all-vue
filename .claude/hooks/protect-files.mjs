#!/usr/bin/env node
// PreToolUse hook (Edit|Write): block Claude from editing secrets, lockfiles, build output, and git internals,
// and ask you first before it edits its own guardrails (.claude/, the ESLint config).
// Exit code 2 blocks the edit and shows the reason to Claude.
import { readFileSync } from 'node:fs'
import path from 'node:path'

let hookInput = {}
try {
  hookInput = JSON.parse(readFileSync(0, 'utf8') || '{}')
} catch {
  process.exit(0)
}

const targetPath = hookInput?.tool_input?.file_path
if (!targetPath) process.exit(0)

const projectRoot = process.env.CLAUDE_PROJECT_DIR || process.cwd()
const relativePath = path
  .relative(projectRoot, path.resolve(projectRoot, targetPath))
  .split(path.sep)
  .join('/')
const fileName = path.basename(relativePath)

const protectionRules = [
  {
    // Every .env* file except .env.example: .env, .env.local, .env.development, .env.production, .env.staging, …
    matches: () => /^\.env(\..+)?$/.test(fileName) && fileName !== '.env.example',
    reason:
      '.env.example is the only env file Claude may edit. Add the new variable to .env.example and tell the user which env files need it.',
  },
  {
    matches: () => fileName === 'pnpm-lock.yaml',
    reason: 'pnpm-lock.yaml is generated. Ask before adding dependencies, then run `pnpm add <pkg>`.',
  },
  {
    matches: () => ['package-lock.json', 'yarn.lock', 'bun.lock', 'bun.lockb'].includes(fileName),
    reason: 'This project uses pnpm only. Never create npm, yarn, or bun lockfiles.',
  },
  { matches: () => /(^|\/)node_modules\//.test(relativePath), reason: 'Never edit files inside node_modules.' },
  { matches: () => /(^|\/)dist\//.test(relativePath), reason: 'dist/ is build output. Change the source in src/ instead.' },
  { matches: () => /(^|\/)\.git\//.test(relativePath), reason: 'Never edit git internals.' },
]

const matchedRule = protectionRules.find((rule) => rule.matches())
if (matchedRule) {
  process.stderr.write(`Blocked edit to ${relativePath}: ${matchedRule.reason}`)
  process.exit(2)
}

// Files that check Claude's own work: editable, but only with your OK.
const confirmationRules = [
  {
    matches: () => relativePath === '.claude' || relativePath.startsWith('.claude/'),
    reason: 'it is part of the Claude Code setup (settings, hooks, rules, skills)',
  },
  {
    matches: () => /^eslint\.(config\.[cm]?[jt]s|project-rules\.ts)$/.test(relativePath),
    reason: "it holds the ESLint rules that check Claude's work",
  },
]
const matchedConfirmationRule = confirmationRules.find((rule) => rule.matches())
if (matchedConfirmationRule) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'ask',
        permissionDecisionReason: `Claude wants to edit ${relativePath}, and ${matchedConfirmationRule.reason}. Approve only if you asked for this change.`,
      },
    }),
  )
}
process.exit(0)
