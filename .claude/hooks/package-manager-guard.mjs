#!/usr/bin/env node
// PreToolUse hook (Bash, PowerShell):
// - blocks npm, npx, and yarn, and tells Claude the pnpm equivalent (exit 2)
// - blocks experimental packages: prerelease versions or tags (@next, @beta, 1.0.0-rc.1, …) in
//   pnpm add / install / update and in pnpm dlx / create (exit 2)
// - forces a confirmation prompt for any pnpm command that adds, removes, or updates packages,
//   with a heads-up for CSS frameworks, preprocessors, and Oxfmt (beta)
// .claude/settings.json also denies npm / npx / yarn as permission rules; this hook adds the pnpm equivalent.
import { readFileSync } from 'node:fs'
import { spawn } from 'node:child_process'

let hookInput = {}
try {
  hookInput = JSON.parse(readFileSync(0, 'utf8') || '{}')
} catch {
  process.exit(0)
}

const shellCommand = hookInput?.tool_input?.command
if (typeof shellCommand !== 'string') process.exit(0)

// --- 1. Split the command line into simple commands ---------------------------------------------

const isPowerShell = hookInput?.tool_name === 'PowerShell'
const ESCAPE_CHARACTER = isPowerShell ? '`' : '\\'
// Outside quotes, these end a simple command. `$(` is handled separately.
const COMMAND_SEPARATOR_PATTERN = isPowerShell ? /[;&|()\n]/ : /[;&|()`\n]/

/** Splits a command line into simple commands: lists of words with quotes removed. */
function splitIntoCommands(commandLine) {
  const commands = []
  let words = []
  let currentWord = ''
  let isInWord = false
  let openQuote = null

  const finishWord = () => {
    if (isInWord) words.push(currentWord)
    currentWord = ''
    isInWord = false
  }
  const finishCommand = () => {
    finishWord()
    if (words.length > 0) commands.push(words)
    words = []
  }

  for (let index = 0; index < commandLine.length; index += 1) {
    const character = commandLine[index]
    if (openQuote) {
      if (character === openQuote) openQuote = null
      else currentWord += character
    } else if (character === '"' || character === "'") {
      openQuote = character
      isInWord = true
    } else if (character === ESCAPE_CHARACTER && index + 1 < commandLine.length) {
      index += 1
      if (commandLine[index] !== '\n') currentWord += commandLine[index]
      isInWord = true
    } else if (character === '$' && commandLine[index + 1] === '(') {
      finishCommand()
      index += 1
    } else if (COMMAND_SEPARATOR_PATTERN.test(character)) {
      finishCommand()
    } else if (/\s/.test(character)) {
      finishWord()
    } else {
      currentWord += character
      isInWord = true
    }
  }
  finishCommand()
  return commands
}

// Words in front of the real command: VAR=value assignments and wrappers such as sudo or env.
const ENVIRONMENT_ASSIGNMENT_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*=/
const WRAPPER_COMMANDS = new Set(['sudo', 'env', 'command', 'exec', 'nohup', 'time', 'nice', 'xargs'])

function stripCommandPrefix(words) {
  let index = 0
  while (index < words.length) {
    if (ENVIRONMENT_ASSIGNMENT_PATTERN.test(words[index])) {
      index += 1
    } else if (WRAPPER_COMMANDS.has(words[index])) {
      index += 1
      while (index < words.length && words[index].startsWith('-')) index += 1
    } else {
      break
    }
  }
  return words.slice(index)
}

/** `/usr/bin/npm`, `npm.cmd`, and `NPM` all name the tool `npm`. */
const toToolName = (word) =>
  word
    .split(/[\\/]/)
    .at(-1)
    .replace(/\.(cmd|exe|ps1|bat)$/i, '')
    .toLowerCase()

const simpleCommands = splitIntoCommands(shellCommand)
  .map(stripCommandPrefix)
  .filter((words) => words.length > 0)

// --- 2. npm / npx / yarn as the command itself ("pnpm install", "npm-run-all", "grep npm" don't match) ---

const PNPM_EQUIVALENTS = {
  npm: '`pnpm install`, `pnpm add <pkg>`, `pnpm remove <pkg>`, `pnpm <script>`',
  npx: '`pnpm exec <tool>` for installed tools, `pnpm dlx <tool>` for one-off tools',
  yarn: '`pnpm install`, `pnpm add <pkg>`, `pnpm <script>`',
}
const forbiddenTool = simpleCommands
  .map((words) => toToolName(words[0]))
  .find((toolName) => Object.hasOwn(PNPM_EQUIVALENTS, toolName))
if (forbiddenTool) {
  process.stderr.write(
    `Blocked: this project uses pnpm only, so \`${forbiddenTool}\` is not allowed. ` +
      `Use ${PNPM_EQUIVALENTS[forbiddenTool]} instead.`,
  )
  process.exit(2)
}

// --- 3. pnpm commands that change dependencies or run a package from the registry ---------------

const ADD_COMMANDS = new Set(['add'])
const INSTALL_COMMANDS = new Set(['install', 'i']) // only with package names: `pnpm install axios`
const REMOVE_COMMANDS = new Set(['remove', 'rm', 'uninstall', 'un'])
const UPDATE_COMMANDS = new Set(['update', 'up', 'upgrade'])
const REMOTE_RUN_COMMANDS = new Set(['dlx', 'create'])
// Everything after these belongs to a script or an installed tool, not to pnpm.
const PASS_THROUGH_COMMANDS = new Set(['run', 'run-script', 'exec', 'test', 't', 'start'])
// pnpm options that take a separate value: `--filter web`, `-C apps/web`.
const OPTIONS_WITH_VALUE = new Set(['--filter', '-F', '--dir', '-C', '--reporter', '--loglevel', '--registry'])

/** Drops options (and the values of options that take one), leaving the positional words. */
function getPositionalWords(words) {
  const positionalWords = []
  for (let index = 0; index < words.length; index += 1) {
    if (OPTIONS_WITH_VALUE.has(words[index])) index += 1
    else if (!words[index].startsWith('-')) positionalWords.push(words[index])
  }
  return positionalWords
}

function splitPackageSpec(packageSpec) {
  const versionSeparatorIndex = packageSpec.lastIndexOf('@')
  if (versionSeparatorIndex <= 0) return { packageName: packageSpec, requestedVersion: '' }
  return {
    packageName: packageSpec.slice(0, versionSeparatorIndex),
    requestedVersion: packageSpec.slice(versionSeparatorIndex + 1),
  }
}

/** `pnpm create vue@latest` runs `create-vue@latest`; `pnpm create @scope/app` runs `@scope/create-app`. */
function toCreatePackageSpec(packageSpec) {
  const { packageName, requestedVersion } = splitPackageSpec(packageSpec)
  let createPackageName = `create-${packageName}`
  if (packageName.startsWith('@')) {
    createPackageName = packageName.includes('/') ? packageName.replace('/', '/create-') : `${packageName}/create`
  }
  return requestedVersion ? `${createPackageName}@${requestedVersion}` : createPackageName
}

/** `pnpm dlx [--package <spec>] <spec> …` and `pnpm create <name> …`: only the package to run matters. */
function parseRemoteRun(kind, remainingWords) {
  const explicitPackageSpecs = []
  let commandPackageSpec = null
  for (let index = 0; index < remainingWords.length; index += 1) {
    const word = remainingWords[index]
    if (word === '--package' || word === '-p') {
      if (index + 1 < remainingWords.length) explicitPackageSpecs.push(remainingWords[index + 1])
      index += 1
    } else if (word.startsWith('--package=')) {
      explicitPackageSpecs.push(word.slice('--package='.length))
    } else if (!word.startsWith('-')) {
      commandPackageSpec = word // everything after this is the tool's own arguments
      break
    }
  }
  let packageSpecs = explicitPackageSpecs
  if (packageSpecs.length === 0 && commandPackageSpec) packageSpecs = [commandPackageSpec]
  if (kind === 'create') packageSpecs = packageSpecs.map(toCreatePackageSpec)
  return { action: 'run', packageSpecs }
}

function parsePnpmCommand(words) {
  const toolName = toToolName(words[0])
  if (toolName === 'pnpx') return parseRemoteRun('dlx', words.slice(1))
  if (toolName !== 'pnpm') return null

  for (let index = 1; index < words.length; index += 1) {
    const word = words[index]
    if (OPTIONS_WITH_VALUE.has(word)) {
      index += 1
      continue
    }
    if (word.startsWith('-')) continue
    if (PASS_THROUGH_COMMANDS.has(word)) return null

    const remainingWords = words.slice(index + 1)
    const packageSpecs = getPositionalWords(remainingWords)
    if (ADD_COMMANDS.has(word)) return { action: 'install', packageSpecs }
    if (INSTALL_COMMANDS.has(word)) return packageSpecs.length > 0 ? { action: 'install', packageSpecs } : null
    if (UPDATE_COMMANDS.has(word)) return { action: 'update', packageSpecs }
    if (REMOVE_COMMANDS.has(word)) return { action: 'remove', packageSpecs }
    if (REMOTE_RUN_COMMANDS.has(word)) return parseRemoteRun(word, remainingWords)
    // Anything else is a script name (`pnpm dev`) or an unknown option's value: keep looking.
  }
  return null
}

const packageCommands = simpleCommands.map(parsePnpmCommand).filter((packageCommand) => packageCommand !== null)
if (packageCommands.length === 0) process.exit(0)

// --- 4. Experimental-release check -------------------------------------------------------------

// Dist-tags that always point at unfinished releases.
const EXPERIMENTAL_TAG_PATTERN =
  /^(next|beta|alpha|rc|canary|nightly|experimental|insiders?|preview|dev|edge|snapshot|pre|prerelease|unstable)([.-]|$)/i
// A semver prerelease: 1.2.3-beta.1, ^2.0.0-rc.3, …
const PRERELEASE_VERSION_PATTERN = /\d+\.\d+\.\d+-[0-9A-Za-z.-]+/
// Specs we can't look up in the registry (git, local paths, workspace links, URLs).
const NON_REGISTRY_SPEC_PATTERN = /^(git\+|git:|github:|gitlab:|bitbucket:|file:|link:|workspace:|https?:|jsr:)|^[./]/
// CSS frameworks and preprocessors: the project default is scoped CSS (CLAUDE.md → Non-negotiable rules).
const CSS_FRAMEWORK_PATTERN =
  /^(tailwindcss|@tailwindcss\/.+|unocss|@unocss\/.+|windicss|bootstrap|bootstrap-vue.*|bulma|sass|sass-embedded|less|stylus)$/
// Oxfmt is beta but versioned 0.x, so the prerelease check can't see it (dependencies.md → the Oxfmt exception).
const BETA_FORMATTER_PATTERN = /^oxfmt$/
// Characters allowed in a spec before we pass it to `pnpm view`.
const SAFE_SPEC_PATTERN = /^[@a-zA-Z0-9._/~^<>=*+-]+$/
// Lookups run in parallel and give up well before the hook's 90 s timeout: a hook that times out
// doesn't block anything, so a slow registry has to end in "ask", never in "allow".
const LOOKUP_TIMEOUT_MS = 45_000

/** Asks the registry which version this spec installs. Resolves to null if the lookup fails or is too slow. */
function resolveRegistryVersion(packageSpec) {
  return new Promise((resolve) => {
    if (!SAFE_SPEC_PATTERN.test(packageSpec)) {
      resolve(null)
      return
    }
    const lookup =
      process.platform === 'win32'
        ? spawn(`pnpm view "${packageSpec}" version --json`, { shell: true })
        : spawn('pnpm', ['view', packageSpec, 'version', '--json'])
    let lookupOutput = ''
    const lookupTimer = setTimeout(() => {
      lookup.kill()
      resolve(null)
    }, LOOKUP_TIMEOUT_MS)
    lookup.stdout.on('data', (outputChunk) => {
      lookupOutput += outputChunk
    })
    lookup.on('error', () => {
      clearTimeout(lookupTimer)
      resolve(null)
    })
    lookup.on('close', (exitCode) => {
      clearTimeout(lookupTimer)
      if (exitCode !== 0 || !lookupOutput.trim()) {
        resolve(null)
        return
      }
      try {
        const matchingVersions = JSON.parse(lookupOutput)
        resolve(Array.isArray(matchingVersions) ? (matchingVersions.at(-1) ?? null) : matchingVersions)
      } catch {
        resolve(null)
      }
    })
  })
}

/** Resolves to { experimentalReason }, { isUnverified: true }, or {} for a stable release. */
async function checkPackageSpec(packageSpec) {
  if (NON_REGISTRY_SPEC_PATTERN.test(packageSpec)) return { isUnverified: true }
  const { requestedVersion } = splitPackageSpec(packageSpec)
  if (EXPERIMENTAL_TAG_PATTERN.test(requestedVersion)) {
    return { experimentalReason: `\`${packageSpec}\` requests the "${requestedVersion}" tag` }
  }
  if (PRERELEASE_VERSION_PATTERN.test(requestedVersion)) {
    return { experimentalReason: `\`${packageSpec}\` is a prerelease version` }
  }
  const resolvedVersion = await resolveRegistryVersion(packageSpec)
  if (resolvedVersion === null) return { isUnverified: true }
  if (PRERELEASE_VERSION_PATTERN.test(String(resolvedVersion))) {
    return { experimentalReason: `\`${packageSpec}\` resolves to prerelease ${resolvedVersion}` }
  }
  return {}
}

const specsToCheck = [
  ...new Set(
    packageCommands.filter(({ action }) => action !== 'remove').flatMap(({ packageSpecs }) => packageSpecs),
  ),
]
const checkResults = await Promise.all(
  specsToCheck.map(async (packageSpec) => ({ packageSpec, ...(await checkPackageSpec(packageSpec)) })),
)

const experimentalReasons = checkResults
  .map(({ experimentalReason }) => experimentalReason)
  .filter((experimentalReason) => experimentalReason !== undefined)
if (experimentalReasons.length > 0) {
  process.stderr.write(
    `Blocked: never install experimental packages (CLAUDE.md → Dependencies). ${experimentalReasons.join('; ')}. ` +
      'Suggest the latest stable release or a stable alternative instead. If the user really wants this ' +
      'release, they must install it themselves.',
  )
  process.exit(2)
}

// --- 5. Confirmation prompt ----------------------------------------------------------------------

const unverifiedSpecs = checkResults.filter(({ isUnverified }) => isUnverified).map(({ packageSpec }) => packageSpec)
const changesDependencies = packageCommands.some(({ action }) => action !== 'run')
// A stable `pnpm dlx` / `pnpm create` is a one-off tool (CLAUDE.md → Environment): normal permission flow.
if (!changesDependencies && unverifiedSpecs.length === 0) process.exit(0)

const addedPackageNames = packageCommands
  .filter(({ action }) => action === 'install' || action === 'update')
  .flatMap(({ packageSpecs }) => packageSpecs.map((packageSpec) => splitPackageSpec(packageSpec).packageName))
const cssFrameworkPackages = addedPackageNames.filter((packageName) => CSS_FRAMEWORK_PATTERN.test(packageName))
const includesBetaFormatter = addedPackageNames.some((packageName) => BETA_FORMATTER_PATTERN.test(packageName))

const describePackageCommand = ({ action, packageSpecs }) => {
  if (action === 'run') return `run ${packageSpecs.join(', ') || 'a package'} from the registry (pnpm dlx / create)`
  return `${action} ${packageSpecs.join(', ') || (action === 'update' ? 'all packages' : 'packages')}`
}

const promptNotes = [
  cssFrameworkPackages.length > 0
    ? `Heads-up: ${cssFrameworkPackages.join(', ')} is a CSS framework or preprocessor, and this project defaults to scoped CSS — approve only if you asked for it.`
    : '',
  includesBetaFormatter ? 'Heads-up: Oxfmt is still beta — the kit uses it only if you chose it yourself.' : '',
  unverifiedSpecs.length > 0 ? `Could not verify that ${unverifiedSpecs.join(', ')} is a stable release.` : '',
  changesDependencies
    ? 'CLAUDE.md requires your OK before installing, updating, or removing packages.'
    : 'Approve only if you expected this one-off tool.',
].filter((promptNote) => promptNote !== '')

process.stdout.write(
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'ask',
      permissionDecisionReason: `pnpm wants to: ${packageCommands.map(describePackageCommand).join('; ')}. ${promptNotes.join(' ')}`,
    },
  }),
)
process.exit(0)
