# lint-rules

## Release

semantic-release publishes from `main` (`alpha` for prereleases). A commit releases the package named in its scope, `all` releases every package:

```
fix(no-filter-map): ignore chains on iterators
feat(all): support ESLint 11
```

Changes in `shared/` or `scripts/` need the scope of each affected package, or `all`. `nuxt-lint` bundles the rules, so the scope of a rule releases it too.

## Writing a rule

Rules use Oxlint's [`createOnce`](https://oxc.rs/docs/guide/usage/linter/writing-js-plugins.html#alternative-api): it runs once for all files, so set per-file state and read `context.options` or `context.filename` in `before`. `eslintCompatPlugin` makes the same code work in ESLint.
