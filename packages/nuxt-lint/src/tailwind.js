/* eslint-disable security/detect-non-literal-fs-filename */
import { existsSync } from 'node:fs'
import { load, resolveFromRoot } from './project.js'

/** Shared by oxlint (.ts) and ESLint (.vue) */
export function tailwindPreset (path) {
  const entryPoint = resolveFromRoot(path)
  if (!existsSync(entryPoint)) throw new Error(`nuxt-lint: Tailwind CSS file not found: ${entryPoint}`)
  const { configs } = load('eslint-plugin-better-tailwindcss')

  return {
    settings: { 'better-tailwindcss': { entryPoint } },
    rules: {
      ...configs['recommended-warn'].rules,
      ...configs['recommended-error'].rules,
      'better-tailwindcss/enforce-consistent-class-order': 'warn',
      // merging classes (px-2 py-2 -> p-2) is slow here, enforce-shorthand-classes does it faster
      'better-tailwindcss/enforce-canonical-classes': ['error', { collapse: false }],
      'better-tailwindcss/enforce-consistent-line-wrapping': 'off',
      'better-tailwindcss/enforce-shorthand-classes': 'error',
      'better-tailwindcss/no-unknown-classes': 'off'
    }
  }
}
