#!/usr/bin/env node
// SessionStart hook: anything printed to stdout becomes context Claude sees at the start of the session.
// Checks the Node.js version, the Node 24 pin, that the required packages are installed,
// whether package.json already contains experimental (prerelease) versions, and whether
// any package.json script uses an experimental CLI flag.
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

const REQUIRED_NODE_MAJOR = 24
const REQUIRED_PACKAGES = ['axios', '@vueuse/core']

const projectRoot = process.env.CLAUDE_PROJECT_DIR || process.cwd()
const environmentWarnings = []

const activeNodeVersion = process.versions.node
if (Number(activeNodeVersion.split('.')[0]) !== REQUIRED_NODE_MAJOR) {
  environmentWarnings.push(
    `This project requires Node.js ${REQUIRED_NODE_MAJOR}, but the active version is v${activeNodeVersion}. ` +
      'Before running any pnpm command, tell the user to switch (`nvm use` or `fnm use` read .nvmrc) and wait for them to confirm.',
  )
}

const packageJsonPath = path.join(projectRoot, 'package.json')
if (existsSync(packageJsonPath)) {
  try {
    const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8'))
    const declaredPackages = { ...packageJson.dependencies, ...packageJson.devDependencies }
    const prereleaseDependencies = Object.entries(declaredPackages)
      .filter(([, versionRange]) => /\d+\.\d+\.\d+-[0-9A-Za-z.-]+/.test(String(versionRange)))
      .map(([packageName, versionRange]) => `${packageName}@${versionRange}`)
    if (prereleaseDependencies.length > 0) {
      environmentWarnings.push(
        `package.json already contains experimental (prerelease) versions: ${prereleaseDependencies.join(', ')}. ` +
          'Mention this to the user once. Never add more experimental packages (CLAUDE.md → Dependencies).',
      )
    }

    const scriptsWithExperimentalFlags = Object.entries(packageJson.scripts ?? {})
      .filter(([, scriptCommand]) => /--experimental[\w-]*/.test(String(scriptCommand)))
      .map(([scriptName, scriptCommand]) => `"${scriptName}": "${scriptCommand}"`)
    if (scriptsWithExperimentalFlags.length > 0) {
      environmentWarnings.push(
        `package.json scripts use experimental flags: ${scriptsWithExperimentalFlags.join(', ')}. ` +
          'Include removing the flag from the `format` script in your one setup question (CLAUDE.md → First-time ' +
          'setup) — `oxfmt src/` if the project uses Oxfmt, `prettier --write src/` if it uses Prettier — and change ' +
          'it only if the user agrees. For any other script, ask the user.',
      )
    }

    const missingPackages = REQUIRED_PACKAGES.filter((packageName) => !(packageName in declaredPackages))
    if (missingPackages.length > 0) {
      environmentWarnings.push(
        `Required packages are not installed: ${missingPackages.join(', ')}. ` +
          `At the start of your first reply, ask the user: "Install ${missingPackages.join(' and ')} with ` +
          `\`pnpm add ${missingPackages.join(' ')}\`?" (in the same message as any setup question). ` +
          "Don't write code that needs them until they're installed.",
      )
    }
  } catch {
    environmentWarnings.push('package.json could not be parsed. Tell the user before doing anything else.')
  }
}

// Node 24 pin: .nvmrc, engines.node, packageManager, and engineStrict in pnpm-workspace.yaml.
const missingNodePins = []
const nvmrcPath = path.join(projectRoot, '.nvmrc')
const nvmrcContent = existsSync(nvmrcPath) ? readFileSync(nvmrcPath, 'utf8').trim() : ''
if (!nvmrcContent.startsWith(String(REQUIRED_NODE_MAJOR))) missingNodePins.push(`.nvmrc containing ${REQUIRED_NODE_MAJOR}`)

if (existsSync(packageJsonPath)) {
  try {
    const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8'))
    if (packageJson.engines?.node !== `${REQUIRED_NODE_MAJOR}.x`) {
      missingNodePins.push(`"engines": { "node": "${REQUIRED_NODE_MAJOR}.x" } in package.json`)
    }
    if (!String(packageJson.packageManager ?? '').startsWith('pnpm@')) {
      missingNodePins.push('"packageManager": "pnpm@<version>" in package.json')
    }
  } catch {
    // Already reported above.
  }
}

const pnpmWorkspacePath = path.join(projectRoot, 'pnpm-workspace.yaml')
const pnpmWorkspaceContent = existsSync(pnpmWorkspacePath) ? readFileSync(pnpmWorkspacePath, 'utf8') : ''
if (!/^engineStrict:\s*true\b/m.test(pnpmWorkspaceContent)) missingNodePins.push('engineStrict: true in pnpm-workspace.yaml')

if (missingNodePins.length > 0) {
  environmentWarnings.push(
    `Node ${REQUIRED_NODE_MAJOR} is not fully pinned. Missing: ${missingNodePins.join('; ')}. ` +
      'Before your first code change, ask the user once whether to add them — one question listing everything ' +
      'missing (CLAUDE.md → First-time setup). Add them only if they agree, and mention it in your summary.',
  )
}

if (environmentWarnings.length > 0) {
  process.stdout.write(`ENVIRONMENT CHECK:\n- ${environmentWarnings.join('\n- ')}\n`)
}
process.exit(0)
