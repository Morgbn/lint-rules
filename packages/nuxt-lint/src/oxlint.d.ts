import type { OxlintConfig } from 'oxlint'

export interface NuxtOxlintOptions extends OxlintConfig {
  /** CSS entry point, relative to the config file. Enables the Tailwind CSS rules. */
  tailwind?: string
}

/** Config of `oxlint.config.ts`. The project's options are added to the preset, its `rules` win over every preset rule. */
export function defineOxlintConfig (options?: NuxtOxlintOptions): OxlintConfig
