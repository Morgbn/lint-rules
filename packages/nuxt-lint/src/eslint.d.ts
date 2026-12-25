import type { Linter } from 'eslint'

export interface NuxtEslintOptions {
  /** CSS entry point, relative to the config file. Enables the Tailwind CSS rules. */
  tailwind?: string
  /** Globs of the YAML translation files. Enables the YAML rules. */
  i18n?: string | string[]
  /** Rules of `.vue` files */
  rules?: Linter.RulesRecord
}

/** Config of `eslint.config.js`: Vue templates and YAML, the rest is linted by oxlint. `configs` are added at the end. */
export function defineEslintConfig (options?: NuxtEslintOptions, ...configs: Linter.Config[]): Linter.Config[]
