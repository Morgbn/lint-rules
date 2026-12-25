import { load } from './project.js'
import { tailwindPreset } from './tailwind.js'

// plugin defaults (inline elements) + link components: setting `ignores` replaces the defaults
const inlineElements = `
  pre textarea router-link RouterLink nuxt-link NuxtLink u-link ULink a abbr audio b bdi bdo canvas cite code data del dfn em i
  iframe ins kbd label map mark noscript object output picture q ruby s samp small span strong sub sup svg time u var video
`.trim().split(/\s+/)

/**
 * Config of `eslint.config.js`, for what oxlint can't parse: Vue templates and YAML.
 * `rules` apply to `.vue` files and win over the preset, `configs` are added at the end.
 */
export function defineEslintConfig ({ tailwind: tailwindPath, i18n, rules } = {}, ...configs) {
  const { defineConfig } = load('eslint/config')
  const tailwind = tailwindPath && tailwindPreset(tailwindPath)

  return defineConfig([
    { ignores: ['**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}', '**/dist', '**/.nuxt', '**/.output', '**/public', '**/playwright-report', '**/test-results'] },
    {
      files: ['**/*.vue'],
      extends: [load('eslint-plugin-vue').configs['flat/recommended']],
      languageOptions: { parserOptions: { parser: load('@typescript-eslint/parser') } },
      plugins: {
        '@typescript-eslint': load('@typescript-eslint/eslint-plugin'),
        ...tailwind && { 'better-tailwindcss': load('eslint-plugin-better-tailwindcss') }
      },
      settings: { ...tailwind?.settings },
      rules: {
        ...tailwind?.rules,
        // oxlint reports nothing in .vue files: it can't see template usages
        '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' }],
        'vue/array-bracket-spacing': ['error', 'never'],
        'vue/arrow-spacing': ['error', { before: true, after: true }],
        'vue/block-spacing': ['error', 'always'],
        'vue/block-tag-newline': ['error', { multiline: 'always', singleline: 'always' }],
        'vue/brace-style': ['error', 'stroustrup', { allowSingleLine: true }],
        'vue/comma-dangle': ['error', 'never'],
        'vue/comma-spacing': ['error', { before: false, after: true }],
        'vue/comma-style': ['error', 'last'],
        'vue/component-name-in-template-casing': ['error', 'kebab-case', { registeredComponentsOnly: false }],
        'vue/html-comment-content-spacing': ['error', 'always', { exceptions: ['-'] }],
        'vue/html-indent': ['error', 2],
        'vue/html-quotes': ['error', 'double'],
        'vue/key-spacing': ['error', { beforeColon: false, afterColon: true }],
        'vue/keyword-spacing': ['error', { before: true, after: true }],
        'vue/max-attributes-per-line': ['warn', { singleline: 5, multiline: 1 }],
        'vue/multi-word-component-names': 'off',
        'vue/multiline-html-element-content-newline': ['error', { ignoreWhenEmpty: true, ignores: inlineElements }],
        'vue/object-curly-spacing': ['error', 'always'],
        'vue/object-property-newline': ['error', { allowAllPropertiesOnSameLine: true }],
        'vue/one-component-per-file': 'off',
        'vue/operator-linebreak': ['error', 'before'],
        'vue/padding-line-between-blocks': ['error', 'always'],
        'vue/quote-props': ['error', 'consistent-as-needed'],
        'vue/require-default-prop': 'off',
        'vue/singleline-html-element-content-newline': ['error', { ignoreWhenNoAttributes: true, ignoreWhenEmpty: true, ignores: inlineElements }],
        'vue/space-in-parens': ['error', 'never'],
        'vue/template-curly-spacing': ['error', 'never'],
        ...rules
      }
    },
    ...i18n
      ? [{
          files: [i18n].flat(),
          plugins: { yml: load('eslint-plugin-yml') },
          language: 'yml/yaml',
          rules: {
            'yml/key-spacing': ['error', { beforeColon: false, afterColon: true }],
            'yml/plain-scalar': ['error', 'never', { overrides: { mappingKey: 'always' } }],
            'yml/quotes': ['error', { prefer: 'double', avoidEscape: false }],
            'yml/sort-keys': ['error', { pathPattern: '.*', order: { type: 'asc', caseSensitive: false, natural: true } }]
          }
        }]
      : [],
    ...configs
  ])
}
