# lint-rules

`packages/nuxt-lint` is a ready-to-use config for Nuxt and Vue projects, which includes all the rules. The others hold one rule each, each built into `eslint-plugin-<rule>` (`dist/eslint`) and `oxlint-plugin-<rule>` (`dist/oxlint`) with the same version. `lintTargets` in its `package.json` lists the supported linters.

```sh
pnpm install
pnpm test # builds, then runs the same cases with ESLint's and Oxlint's RuleTester
```

## Release

semantic-release publishes from `main` (`alpha` for prereleases). A commit releases the package named in its scope, `all` releases every package:

```
fix(no-filter-map): ignore chains on iterators
feat(all): support ESLint 11
```

Changes in `shared/` or `scripts/` need the scope of each affected package, or `all`. `nuxt-lint` bundles the rules, so the scope of a rule releases it too.

## Writing a rule

Rules use Oxlint's [`createOnce`](https://oxc.rs/docs/guide/usage/linter/writing-js-plugins.html#alternative-api): it runs once for all files, so set per-file state and read `context.options` or `context.filename` in `before`. `eslintCompatPlugin` makes the same code work in ESLint.
