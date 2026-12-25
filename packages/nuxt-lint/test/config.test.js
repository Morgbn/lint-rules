import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { delimiter, dirname, join, resolve } from 'node:path'
import { after, describe, it } from 'node:test'

// the linters are found without pnpm too
const PATH = [resolve('node_modules/.bin'), resolve('../../node_modules/.bin'), process.env.PATH].join(delimiter)
const projects = []
after(() => projects.forEach(dir => rmSync(dir, { recursive: true })))

/** A project that only sees the config package: none of the plugins is installed in it */
function createProject (files) {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'nuxt-lint-')))
  projects.push(dir)
  mkdirSync(join(dir, 'node_modules'))
  symlinkSync(resolve('.'), join(dir, 'node_modules/nuxt-lint'))
  symlinkSync(realpathSync('node_modules/tailwindcss'), join(dir, 'node_modules/tailwindcss'))
  for (const [path, content] of Object.entries({ 'package.json': '{ "type": "module" }', ...files })) {
    mkdirSync(dirname(join(dir, path)), { recursive: true })
    writeFileSync(join(dir, path), content)
  }
  return dir
}

function lint (cwd, ...args) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [resolve('dist/cli.js'), ...args], { cwd, env: { ...process.env, PATH }, encoding: 'utf8' })
  // oxlint only prints this summary in some environments
  const summary = /^(?:Found 0 warnings and 0 errors\.|Finished in .*)\n/gm
  return { status, output: `${stdout}${stderr}`.replace(summary, '') }
}

const config = (fn, options = '', entry = 'nuxt-lint') => `import { ${fn} } from '${entry}'\n\nexport default ${fn}(${options})\n`
const vue = (script, template) => `<script setup lang="ts">\n${script}\n</script>\n\n<template>\n  ${template}\n</template>\n`

describe('nuxt-lint', () => {
  it('reports scripts, templates and translations', () => {
    const { status, output } = lint(createProject({
      'oxlint.config.ts': config('defineOxlintConfig', '{ tailwind: \'./main.css\' }'),
      'eslint.config.js': config('defineEslintConfig', '{ tailwind: \'./main.css\', i18n: \'lang/*.yaml\' }'),
      'main.css': '@import "tailwindcss";\n',
      'a.ts': 'export const ids = (list: { id: string }[]) => list.filter(l => l.id).map(l => l.id);\n',
      'B.vue': vue('const unused = 1\nconst go = () => 1', '<p class="px-2 py-2" @click="go" v-for="i in 3">a</p>'),
      'lang/en.yaml': 'b: "1"\na: \'2\'\n'
    }))
    assert.equal(status, 1)
    for (const rule of ['stylistic(semi)', 'no-filter-map', 'vue-setup-without-arrow-fn', 'vue/require-v-for-key', 'no-unused-vars', 'enforce-shorthand-classes', 'yml/sort-keys', 'yml/quotes']) assert.ok(output.includes(rule), `${rule} missing in:\n${output}`)
  })

  it('accepts a clean project without options, from a sub-folder too', () => {
    const dir = createProject({
      'oxlint.config.ts': config('defineOxlintConfig'),
      'eslint.config.js': config('defineEslintConfig'),
      'app/a.ts': 'export const a = 1\n',
      'app/B.vue': vue('const label = \'a\'', '<p>{{ label }}</p>')
    })
    for (const cwd of [dir, join(dir, 'app')]) assert.deepEqual(lint(cwd), { status: 0, output: '' })
  })

  it('lets the rules of the project win over every preset rule', () => {
    const file = { 'a.ts': 'let a = 1\nexport const b = () => a;\n', 'B.vue': vue('defineProps<{ a: string }>()', '<p v-html="a" />') }
    const off = '{ rules: { \'prefer-const\': \'off\', \'@stylistic/semi\': \'off\' } }'
    const preset = lint(createProject({ ...file, 'oxlint.config.ts': config('defineOxlintConfig'), 'eslint.config.js': config('defineEslintConfig') }))
    for (const rule of ['prefer-const', 'stylistic(semi)', 'vue/no-v-html']) assert.ok(preset.output.includes(rule), `${rule} missing in:\n${preset.output}`)
    const project = lint(createProject({ ...file, 'oxlint.config.ts': config('defineOxlintConfig', off), 'eslint.config.js': config('defineEslintConfig', '{ rules: { \'vue/no-v-html\': \'off\' } }') }))
    assert.deepEqual(project, { status: 0, output: '' })
  })

  it('fixes files with both linters', () => {
    const dir = createProject({
      'oxlint.config.ts': config('defineOxlintConfig'),
      'eslint.config.js': config('defineEslintConfig'),
      'B.vue': vue('const label = \'a\';', '<p   >{{label}}</p>')
    })
    lint(dir, '--fix')
    assert.deepEqual(lint(dir), { status: 0, output: '' })
  })

  it('runs only the configured linters', () => {
    const files = { 'a.ts': 'export const a = 1;\n', 'B.vue': vue('defineProps<{ a: string }>()', '<p v-html="a" />') }
    const oxlint = lint(createProject({ ...files, 'oxlint.config.ts': config('defineOxlintConfig', '', 'nuxt-lint/oxlint') })).output
    assert.ok(oxlint.includes('stylistic(semi)') && !oxlint.includes('vue/no-v-html'), oxlint)
    const eslint = lint(createProject({ ...files, 'eslint.config.js': config('defineEslintConfig', '', 'nuxt-lint/eslint') })).output
    assert.ok(eslint.includes('vue/no-v-html') && !eslint.includes('stylistic(semi)'), eslint)
    const none = lint(createProject(files))
    assert.equal(none.status, 1)
    assert.match(none.output, /no oxlint\.config or eslint\.config file found/)
  })

  it('skips node_modules without a .gitignore', () => {
    const dir = createProject({ 'oxlint.config.ts': config('defineOxlintConfig'), 'node_modules/dep/index.js': 'var a = 1;\n' })
    assert.deepEqual(lint(dir), { status: 0, output: '' })
  })

  it('explains a wrong Tailwind CSS path', () => {
    const { status, output } = lint(createProject({ 'oxlint.config.ts': config('defineOxlintConfig', '{ tailwind: \'./nope.css\' }'), 'eslint.config.js': config('defineEslintConfig'), 'a.ts': 'export const a = 1\n' }))
    assert.notEqual(status, 0)
    assert.match(output, /Tailwind CSS file not found: .*nope\.css/)
  })
})
