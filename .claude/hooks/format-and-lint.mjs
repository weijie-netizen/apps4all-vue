#!/usr/bin/env node
// PostToolUse hook (Edit|Write): after Claude edits a file, format it (Oxfmt if installed, otherwise Prettier),
// then run oxlint --fix and ESLint --fix on it.
// If lint errors remain, exit 2 so Claude sees them and fixes them.
// Uses the project's local node_modules and silently skips tools that aren't installed.
import { existsSync, readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import path from 'node:path'

const FORMATTABLE_EXTENSIONS = new Set(['.vue', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.css', '.scss'])
const LINTABLE_EXTENSIONS = new Set(['.vue', '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs'])

let hookInput = {}
try {
  hookInput = JSON.parse(readFileSync(0, 'utf8') || '{}')
} catch {
  process.exit(0)
}

const projectRoot = process.env.CLAUDE_PROJECT_DIR || process.cwd()
const editedFilePath = hookInput?.tool_input?.file_path
if (!editedFilePath) process.exit(0)

const absolutePath = path.resolve(projectRoot, editedFilePath)
const relativePath = path.relative(projectRoot, absolutePath)
const fileExtension = path.extname(absolutePath).toLowerCase()
const isOutsideSourceCode =
  !existsSync(absolutePath) ||
  relativePath.startsWith('..') ||
  /(^|[\\/])(node_modules|dist|\.claude)([\\/]|$)/.test(relativePath)
if (isOutsideSourceCode) process.exit(0)

const resolveLocalTool = (toolPath) => path.join(projectRoot, 'node_modules', toolPath)
const runNodeScript = (scriptPath, scriptArgs) =>
  spawnSync(process.execPath, [scriptPath, ...scriptArgs], { cwd: projectRoot, encoding: 'utf8' })

// Formatter: Oxfmt when the project has it, otherwise Prettier (CLAUDE.md → Stack).
if (FORMATTABLE_EXTENSIONS.has(fileExtension)) {
  const oxfmtPath = resolveLocalTool('oxfmt/bin/oxfmt')
  const prettierPath = resolveLocalTool('prettier/bin/prettier.cjs')
  if (existsSync(oxfmtPath)) {
    runNodeScript(oxfmtPath, ['--no-error-on-unmatched-pattern', absolutePath])
  } else if (existsSync(prettierPath)) {
    runNodeScript(prettierPath, ['--write', '--log-level', 'warn', absolutePath])
  }
}

const remainingProblems = []

if (LINTABLE_EXTENSIONS.has(fileExtension)) {
  const oxlintPath = resolveLocalTool('oxlint/bin/oxlint')
  if (existsSync(oxlintPath)) {
    const oxlintRun = runNodeScript(oxlintPath, ['--fix', absolutePath])
    if (oxlintRun.status === 1) remainingProblems.push(`oxlint:\n${oxlintRun.stdout}${oxlintRun.stderr}`)
  }

  const eslintPath = resolveLocalTool('eslint/bin/eslint.js')
  if (existsSync(eslintPath)) {
    const eslintRun = runNodeScript(eslintPath, ['--fix', '--no-warn-ignored', absolutePath])
    if (eslintRun.status === 1) remainingProblems.push(`ESLint:\n${eslintRun.stdout}${eslintRun.stderr}`)
    if (eslintRun.status && eslintRun.status > 1) {
      // Exit 2 so Claude sees this: with exit 1 only you would get a notice, and later edits would go unlinted.
      process.stderr.write(
        `ESLint could not run on ${relativePath}, so this edit was not linted:\n${eslintRun.stderr}\n` +
          'Tell the user. Do not edit the ESLint config or eslint.project-rules.ts to work around it.',
      )
      process.exit(2)
    }
  }
}

if (remainingProblems.length > 0) {
  process.stderr.write(
    `Lint errors remain in ${relativePath} after autofix. Fix them before continuing ` +
      `(rules are explained in CLAUDE.md and .claude/rules/):\n\n${remainingProblems.join('\n')}`,
  )
  process.exit(2)
}

process.exit(0)
