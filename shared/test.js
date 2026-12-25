import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it } from 'node:test'
import * as tsParser from '@typescript-eslint/parser'
import { RuleTester as EslintTester } from 'eslint'
import { RuleTester as OxlintTester } from 'oxlint/plugins-dev'

const TESTERS = {
  eslint: () => new EslintTester({ languageOptions: { parser: tsParser } }),
  oxlint: () => new OxlintTester({ languageOptions: { parserOptions: { lang: 'ts' } } })
}
for (const Tester of [EslintTester, OxlintTester]) Object.assign(Tester, { describe, it, itOnly: it.only })

/** Runs the same cases against each built package (dist/<linter>) of the current folder */
export async function testRule (cases) {
  const { name, lintTargets } = JSON.parse(readFileSync('package.json', 'utf8'))
  for (const linter of lintTargets) {
    const { default: plugin } = await import(resolve(`dist/${linter}/index.js`))
    describe(linter, () => TESTERS[linter]().run(name, plugin.rules[name], cases))
  }
}
