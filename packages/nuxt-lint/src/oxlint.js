import { fileURLToPath } from 'node:url'
import { load, resolvePackage } from './project.js'
import { tailwindPreset } from './tailwind.js'

const setAll = (severity, rules) => Object.fromEntries(rules.map(rule => [rule, severity]))
const isUnusedTech = rule => /^sonarjs\/(?:aws-|jsx-|chai-|no-angular-|no-hook-setter-|no-useless-react-|no-uniq-key$|prefer-read-only-props$|review-blockchain-)/.test(rule)

const testRules = [
  'assertions-in-test-cases',
  'assertions-in-tests',
  'async-test-assertions',
  'disabled-timeout',
  'explicit-test-skip',
  'hooks-before-test-cases',
  'inverted-assertion-arguments',
  'no-code-after-done',
  'no-debug-commands-in-ui-tests',
  'no-duplicate-parameterized-test-case',
  'no-duplicate-test-title',
  'no-empty-parameterized-test-dataset',
  'no-empty-test-title',
  'no-exclusive-tests',
  'no-fixed-wait-in-tests',
  'no-incompatible-assertion-types',
  'no-incomplete-assertions',
  'no-same-argument-assert',
  'no-skipped-tests',
  'no-trivial-assertions',
  'parameterized-tests',
  'prefer-cypress-should',
  'prefer-specific-assertions',
  'stable-tests',
  'synchronous-exception-assertions',
  'synchronous-suite-callback',
  'test-check-exception',
  'testing-library-prefer-query-by-disappearance',
  'testing-library-query-assertion',
  'vitest-mock-at-module-scope'
].map(rule => `sonarjs/${rule}`)

const packagePlugin = (name, packageName = `eslint-plugin-${name}`) => ({ name, specifier: resolvePackage(packageName) })
const customPlugin = name => ({ name, specifier: fileURLToPath(new URL(`./plugins/${name}.js`, import.meta.url)) })

// Vue templates and YAML are linted by ESLint: oxlint can't parse them
function createPreset (tailwind) {
  const js = load('@eslint/js')
  const regexp = load('eslint-plugin-regexp')
  const security = load('eslint-plugin-security')
  const sonarjs = load('eslint-plugin-sonarjs')
  const stylistic = load('@stylistic/eslint-plugin')
  // useless with TypeScript (`no-undef`) or already syntax errors
  const { 'no-undef': _undef, 'no-dupe-args': _args, 'no-octal': _octal, ...recommended } = js.configs.recommended.rules

  return {
    plugins: ['import', 'unicorn', 'typescript', 'jsdoc'],
    jsPlugins: [
      packagePlugin('@nuxt', '@nuxt/eslint-plugin'),
      packagePlugin('@stylistic', '@stylistic/eslint-plugin'),
      packagePlugin('clean-timer'),
      // `jsdoc` is reserved by the native plugin, which misses some rules
      packagePlugin('jsdoc-js', 'eslint-plugin-jsdoc'),
      packagePlugin('regexp'),
      packagePlugin('security'),
      packagePlugin('sonarjs'),
      ...tailwind ? [packagePlugin('better-tailwindcss')] : [],
      customPlugin('no-commented-code'),
      customPlugin('no-filter-map'),
      customPlugin('no-recursive-calls'),
      customPlugin('vue-declaration-order'),
      customPlugin('vue-setup-without-arrow-fn')
    ],
    categories: { correctness: 'off' },
    env: { builtin: true, browser: true, node: true },
    settings: { ...tailwind?.settings },
    // node_modules: only skipped by default when git ignores it
    ignorePatterns: ['**/node_modules', '**/dist', '**/.nuxt', '**/.output', '**/public', '**/playwright-report', '**/test-results'],
    rules: {
      ...recommended,
      ...regexp.configs['flat/recommended'].rules,
      ...stylistic.configs.customize({ commaDangle: 'never', braceStyle: '1tbs', quoteProps: 'as-needed' }).rules,
      ...security.configs.recommended.rules,
      ...Object.fromEntries(Object.entries(sonarjs.configs.recommended.rules ?? {}).filter(([rule]) => !isUnusedTech(rule))),
      // faster native versions, some of them disabled by the regexp preset
      ...setAll('error', ['block-scoped-var', 'no-empty-character-class', 'no-invalid-regexp', 'no-useless-backreference']),
      'no-labels': ['error', { allowLoop: true }],
      ...setAll('off', [
        'regexp/no-empty-character-class',
        'regexp/no-invalid-regexp',
        'regexp/no-useless-backreference',
        'regexp/no-useless-escape',
        'sonarjs/block-scoped-var',
        'sonarjs/no-control-regex',
        'sonarjs/no-delete-var',
        'sonarjs/no-empty-character-class',
        'sonarjs/no-fallthrough',
        'sonarjs/no-invalid-regexp',
        'sonarjs/no-labels',
        'sonarjs/no-misleading-character-class',
        'sonarjs/no-regex-spaces',
        'sonarjs/no-useless-catch'
      ]),
      ...setAll('off', testRules), // enabled on test files only, see overrides
      ...setAll('off', [
        'sonarjs/anchor-precedence',
        'sonarjs/code-eval', // detected by security/detect-eval-with-expression
        'sonarjs/cognitive-complexity',
        'sonarjs/hashing',
        'sonarjs/no-clear-text-protocols',
        'sonarjs/no-commented-code', // replaced by no-commented-code/no-commented-code
        'sonarjs/no-empty-collection',
        'sonarjs/no-hardcoded-ip',
        'sonarjs/no-hardcoded-passwords',
        'sonarjs/no-ignored-exceptions',
        'sonarjs/no-nested-assignment',
        'sonarjs/no-nested-conditional',
        'sonarjs/no-nested-functions',
        'sonarjs/no-nested-template-literals',
        'sonarjs/no-unused-vars',
        'sonarjs/pseudo-random',
        'sonarjs/redundant-type-aliases',
        'sonarjs/regex-complexity',
        'sonarjs/slow-regex',
        'sonarjs/todo-tag',
        'sonarjs/unused-import', // doesn't see usages in Vue templates, covered by no-unused-vars
        'sonarjs/updated-loop-counter',
        'sonarjs/use-type-alias'
      ]),
      'sonarjs/array-constructor': 'error',
      'no-commented-code/no-commented-code': 'warn',
      'sonarjs/prefer-immediate-return': 'error',
      'security/detect-object-injection': 'off', // allow object[expression]
      'security/detect-unsafe-regex': 'warn',
      ...setAll('error', [
        '@nuxt/prefer-import-meta',
        'clean-timer/assign-timer-id',
        'import/first',
        'import/newline-after-import',
        'import/no-duplicates',
        'import/no-mutable-exports',
        'import/no-named-default',
        'no-filter-map/no-filter-map',
        'no-recursive-calls/no-recursive-calls',
        'unicorn/error-message',
        'unicorn/escape-case',
        'unicorn/no-array-for-each',
        'unicorn/no-instanceof-array',
        'unicorn/no-new-array',
        'unicorn/no-new-buffer',
        'unicorn/number-literal-case',
        'unicorn/prefer-dom-node-text-content',
        'unicorn/prefer-includes',
        'unicorn/prefer-node-protocol',
        'unicorn/prefer-string-starts-ends-with',
        'unicorn/prefer-type-error',
        'unicorn/throw-new-error'
      ]),
      ...setAll('warn', [
        'jsdoc/check-access',
        'jsdoc/check-property-names',
        'jsdoc/empty-tags',
        'jsdoc/implements-on-classes',
        'jsdoc/no-defaults',
        'jsdoc/require-param-name',
        'jsdoc/require-property',
        'jsdoc/require-property-description',
        'jsdoc/require-property-name',
        'jsdoc/require-returns-description',
        'jsdoc-js/check-alignment',
        'jsdoc-js/check-param-names',
        'jsdoc-js/check-types',
        'jsdoc-js/multiline-blocks',
        'jsdoc-js/no-multi-asterisks',
        'jsdoc-js/require-returns-check',
        'jsdoc-js/require-yields-check'
      ]),
      'unicorn/prefer-number-properties': ['error', { checkInfinity: false, checkNaN: false }],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      curly: ['error', 'multi', 'consistent'],
      'no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' }],
      '@stylistic/space-before-function-paren': ['warn', { anonymous: 'always', named: 'always', asyncArrow: 'always' }],
      '@stylistic/max-statements-per-line': ['error', { max: 2 }]
    },
    overrides: [
      {
        files: ['**/tests/**/*.ts', '**/*.{test,spec}.ts'],
        rules: setAll('error', testRules)
      },
      {
        files: ['**/*.{ts,mts,cts,vue}'],
        rules: {
          // checked by TypeScript
          ...setAll('off', [
            'constructor-super',
            'getter-return',
            'no-class-assign',
            'no-const-assign',
            'no-dupe-class-members',
            'no-dupe-keys',
            'no-func-assign',
            'no-import-assign',
            'no-new-native-nonconstructor',
            'no-obj-calls',
            'no-redeclare',
            'no-setter-return',
            'no-this-before-super',
            'no-unreachable',
            'no-unsafe-negation',
            'no-with',
            'valid-typeof'
          ]),
          ...setAll('error', [
            'no-array-constructor',
            'no-unused-expressions',
            'no-useless-constructor',
            'no-var',
            'prefer-const',
            'prefer-rest-params',
            'prefer-spread',
            'typescript/no-duplicate-enum-values',
            'typescript/no-dynamic-delete',
            'typescript/no-empty-object-type',
            'typescript/no-explicit-any',
            'typescript/no-extra-non-null-assertion',
            'typescript/no-extraneous-class',
            'typescript/no-import-type-side-effects',
            'typescript/no-invalid-void-type',
            'typescript/no-misused-new',
            'typescript/no-namespace',
            'typescript/no-non-null-asserted-nullish-coalescing',
            'typescript/no-non-null-asserted-optional-chain',
            'typescript/no-require-imports',
            'typescript/no-this-alias',
            'typescript/no-unnecessary-type-constraint',
            'typescript/no-unsafe-declaration-merging',
            'typescript/no-unsafe-function-type',
            'typescript/no-wrapper-object-types',
            'typescript/prefer-as-const',
            'typescript/prefer-literal-enum-member',
            'typescript/prefer-namespace-keyword',
            'typescript/triple-slash-reference'
          ]),
          'typescript/array-type': ['error', { default: 'array' }],
          'typescript/ban-ts-comment': ['error', { minimumDescriptionLength: 10 }],
          'typescript/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
          'typescript/consistent-type-imports': ['error', { disallowTypeAnnotations: false, prefer: 'type-imports' }]
        }
      },
      ...tailwind ? [{ files: ['**/*.ts'], rules: tailwind.rules }] : [],
      {
        files: ['**/*.vue'],
        rules: {
          // need the template: the first one is checked by ESLint
          'no-unused-vars': 'off',
          'no-useless-assignment': 'off',
          'vue-setup-without-arrow-fn/vue-setup-without-arrow-fn': 'error',
          'vue-declaration-order/vue-declaration-order': 'error'
        }
      },
      {
        files: ['**/pages/**/*.{ts,vue}'],
        rules: { '@nuxt/no-page-meta-runtime-values': 'error' }
      },
      {
        files: ['**/nuxt.config.ts'],
        rules: { '@nuxt/no-nuxt-config-test-key': 'error', '@nuxt/nuxt-config-keys-order': 'error' }
      }
    ]
  }
}

/** Config of `oxlint.config.ts`. The project's options are added to the preset, its `rules` win over every preset rule. */
export function defineOxlintConfig ({ tailwind, plugins = [], jsPlugins = [], settings, env, ignorePatterns = [], rules, overrides = [], ...config } = {}) {
  const preset = createPreset(tailwind && tailwindPreset(tailwind))

  return {
    ...preset,
    ...config,
    plugins: [...new Set([...preset.plugins, ...plugins])],
    jsPlugins: [...preset.jsPlugins, ...jsPlugins],
    settings: { ...preset.settings, ...settings },
    env: { ...preset.env, ...env },
    ignorePatterns: [...preset.ignorePatterns, ...ignorePatterns],
    overrides: [
      ...preset.overrides,
      // as an override: the preset's ones would win over top-level rules
      ...rules ? [{ files: ['**/*'], rules }] : [],
      ...overrides
    ]
  }
}
