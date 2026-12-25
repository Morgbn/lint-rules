# lint-rules

## Packages

[nuxt-lint](https://www.npmjs.com/package/nuxt-lint): ready-to-use config for Nuxt and Vue projects, which includes all the rules below. Oxlint checks the scripts, ESLint the templates and YAML.

The others hold one rule each:

| ESLint | Oxlint | Description |
| --- | --- | --- |
| - | [oxlint-plugin-no-commented-code](https://www.npmjs.com/package/oxlint-plugin-no-commented-code) | Make `sonarjs/no-commented-code` work in Oxlint (with ESLint, use `eslint-plugin-sonarjs` directly) |
| [eslint-plugin-no-filter-map](https://www.npmjs.com/package/eslint-plugin-no-filter-map) | [oxlint-plugin-no-filter-map](https://www.npmjs.com/package/oxlint-plugin-no-filter-map) | Disallow `.filter().map()`, `.filter().flatMap()` and `.map().filter()` chains in favor of a single `reduce` |
| [eslint-plugin-no-recursive-calls](https://www.npmjs.com/package/eslint-plugin-no-recursive-calls) | [oxlint-plugin-no-recursive-calls](https://www.npmjs.com/package/oxlint-plugin-no-recursive-calls) | Disallow functions calling themselves |
| [eslint-plugin-vue-declaration-order](https://www.npmjs.com/package/eslint-plugin-vue-declaration-order) | [oxlint-plugin-vue-declaration-order](https://www.npmjs.com/package/oxlint-plugin-vue-declaration-order) | Enforce the declaration order in Vue 3 `<script setup>` |
| [eslint-plugin-vue-setup-without-arrow-fn](https://www.npmjs.com/package/eslint-plugin-vue-setup-without-arrow-fn) | [oxlint-plugin-vue-setup-without-arrow-fn](https://www.npmjs.com/package/oxlint-plugin-vue-setup-without-arrow-fn) | Enforce function declarations over arrow functions at the root of Vue 3 `<script setup>` |

## Setup

To use `nuxt-lint` in a Nuxt or Vue project:

1. Install (Node ≥ 22.12):

   ```sh
   pnpm add -D nuxt-lint oxlint eslint
   ```

2. Create `oxlint.config.ts`, for scripts (`.ts`, `.js`, `<script>` in `.vue`):

   ```ts
   import { defineOxlintConfig } from 'nuxt-lint/oxlint'

   export default defineOxlintConfig()
   ```

3. Create `eslint.config.mjs`, for Vue templates:

   ```js
   import { defineEslintConfig } from 'nuxt-lint/eslint'

   export default defineEslintConfig()
   ```

4. Add the scripts to `package.json`:

   ```json
   {
     "scripts": {
       "lint": "nuxt-lint",
       "lint:fix": "nuxt-lint --fix"
     }
   }
   ```

Then run `pnpm lint:fix`.

Optional:

- **Tailwind 4**: pass your CSS entry point to both configs: `{ tailwind: './assets/tailwind.css' }`.
- **YAML translations**: in the ESLint config only, add `{ i18n: 'lang/**/*.yaml' }`. Keys must be sorted and values double-quoted.
- **Your own rules**: add `rules: { … }` to either config. They always win over the preset.
- **Disabling a script rule in a `.vue` file**: use `oxlint-disable`, not `eslint-disable`.

See the [`nuxt-lint` README](packages/nuxt-lint/README.md) for all the options.

## Editors

`oxlint` and `eslint` must be installed in the project. Turn off Prettier and other formatters on the linted files, they can conflict with the style rules of the preset.

### VS Code

Install the extensions [Oxc](https://marketplace.visualstudio.com/items?itemName=oxc.oxc-vscode), [ESLint](https://marketplace.visualstudio.com/items?itemName=dbaeumer.vscode-eslint) and [Vue](https://marketplace.visualstudio.com/items?itemName=Vue.volar), then in `.vscode/settings.json`:

```json
{
  "editor.codeActionsOnSave": {
    "source.fixAll.oxc": "always",
    "source.fixAll.eslint": "always"
  },
  "eslint.validate": ["vue", "yaml"]
}
```

`"yaml"` is only needed with the `i18n` option.

### Zed

Install the extensions Oxc and Vue (ESLint is built in), then in `.zed/settings.json`:

```json
{
  "languages": {
    "JavaScript": {
      "format_on_save": "on",
      "formatter": [{ "code_action": "source.fixAll.oxc" }]
    },
    "TypeScript": {
      "format_on_save": "on",
      "formatter": [{ "code_action": "source.fixAll.oxc" }]
    },
    "Vue.js": {
      "format_on_save": "on",
      "formatter": [
        { "code_action": "source.fixAll.oxc" },
        { "code_action": "source.fixAll.eslint" }
      ]
    }
  }
}
```

If your Zed settings define `language_servers` for one of these languages, add `"oxlint"` to the list (and `"eslint"` for Vue), otherwise nothing is fixed on save.

For YAML translations, use `pnpm lint:fix`.

## Development

Each rule in `packages/<rule>` is built into `eslint-plugin-<rule>` (`dist/eslint`) and `oxlint-plugin-<rule>` (`dist/oxlint`) with the same version. `lintTargets` in its `package.json` lists the supported linters.

```sh
pnpm install
pnpm test # builds, then runs the same cases with ESLint's and Oxlint's RuleTester
```
