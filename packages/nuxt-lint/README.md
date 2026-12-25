# nuxt-lint

Fast linting for Nuxt and Vue projects: [Oxlint](https://oxc.rs) checks the scripts, ESLint only checks what Oxlint can't parse (Vue templates, YAML).

It covers TypeScript, imports, code style, security, SonarJS, regular expressions, Nuxt, Vue and, as an option, Tailwind CSS and translation files.

## Setup

```sh
pnpm add -D nuxt-lint oxlint eslint
```

```ts
// oxlint.config.ts
import { defineOxlintConfig } from 'nuxt-lint'

export default defineOxlintConfig({
  tailwind: './assets/tailwind.css', // optional
  rules: { /* rules of the project */ }
})
```

```js
// eslint.config.mjs
import { defineEslintConfig } from 'nuxt-lint'

export default defineEslintConfig({
  tailwind: './assets/tailwind.css', // optional
  i18n: 'lang/**/*.yaml', // optional
  rules: { /* rules of .vue files */ }
})
```

```json
{
  "scripts": {
    "lint": "nuxt-lint",
    "lint:fix": "nuxt-lint --fix"
  }
}
```

`nuxt-lint` runs every linter that has a config file. In CI or in the editor, `oxlint` and `eslint` can also run on their own.

## Entry points

| Import | Content |
|---|---|
| `nuxt-lint` | `defineOxlintConfig` and `defineEslintConfig` |
| `nuxt-lint/oxlint` | `defineOxlintConfig` only |
| `nuxt-lint/eslint` | `defineEslintConfig` only |

To use a single linter, install only this one and create only its config file.

## Options

- `tailwind`: CSS entry point, relative to the config file. Needs `tailwindcss` 4.
- `i18n` (ESLint): globs of the YAML translation files. Keys must be sorted, values double-quoted.
- `rules`: always win over the preset.
- `defineOxlintConfig` accepts every other [Oxlint option](https://oxc.rs/docs/guide/usage/linter/config-file-reference.html), added to the preset. `defineEslintConfig` accepts more configs as next arguments.

In `.vue` files, disable an Oxlint rule with `oxlint-disable`: ESLint reports unknown rules in `eslint-disable`.

The plugins are included, with fixed versions. To use another version of a plugin, add it to the project's `devDependencies`.
