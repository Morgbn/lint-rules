#!/usr/bin/env node
// Runs the configured linters on the current folder: oxlint (scripts), ESLint (Vue templates, YAML). Arguments are passed to both, e.g. --fix
import { spawn } from 'node:child_process'
import { findConfigDir } from './project.js'

const args = process.argv.slice(2)
const run = command => new Promise((resolve) => {
  // shell: resolves the .cmd shims on Windows
  spawn([command, ...args].join(' '), { stdio: 'inherit', shell: true }).on('close', code => resolve(code ?? 1))
})
const runAll = commands => Promise.all(commands.map(run))

// JS plugins only use one core per process: .vue files and the others are linted separately
const oxlint = findConfigDir('oxlint')
  ? ['**/*.vue', '**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}'].map(ignored => `oxlint --no-error-on-unmatched-pattern --ignore-pattern "${ignored}"`)
  : []
const eslint = findConfigDir('eslint') ? ['eslint . --concurrency 2'] : []

if (!oxlint.length && !eslint.length) {
  console.error('nuxt-lint: no oxlint.config or eslint.config file found')
  process.exitCode = 1
} else {
  // both write .vue files: never in parallel when fixing
  const codes = args.includes('--fix')
    ? [...await runAll(oxlint), ...await runAll(eslint)]
    : await runAll([...oxlint, ...eslint])
  process.exitCode = Math.max(...codes)
}
