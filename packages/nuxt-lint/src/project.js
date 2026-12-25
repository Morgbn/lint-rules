/* eslint-disable security/detect-non-literal-fs-filename */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'

const requireOwn = createRequire(import.meta.url)

/** Folder of the closest config of these linters: they may run in a sub-package */
export function findConfigDir (...linters) {
  const isConfig = file => linters.some(linter => file.startsWith(`${linter}.config.`))
  let dir = process.cwd()
  while (!readdirSync(dir).some(isConfig)) {
    const parent = dirname(dir)
    if (parent === dir) return
    dir = parent
  }
  return dir
}

const root = findConfigDir('oxlint', 'eslint') ?? process.cwd()
const manifest = join(root, 'package.json')
const { dependencies, devDependencies } = existsSync(manifest) ? JSON.parse(readFileSync(manifest, 'utf8')) : {}
const projectDependencies = { ...dependencies, ...devDependencies }

export const resolveFromRoot = path => resolve(root, path)

/** Path of a package: the version declared by the project if any, else ours. A strict install hides our dependencies from the linters. */
export function resolvePackage (name) {
  return (Object.hasOwn(projectDependencies, name) ? createRequire(manifest) : requireOwn).resolve(name)
}

/** Loaded on demand: oxlint doesn't need ESLint's plugins and vice versa */
export function load (name) {
  const module = requireOwn(resolvePackage(name))
  return module.default ?? module
}
