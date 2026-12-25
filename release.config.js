import { readFileSync, readdirSync } from 'node:fs'

// semantic-release runs in a package folder: only commits scoped with its name (or `all`) release it, e.g. `fix(no-filter-map): …`.
// nuxt-lint bundles the rules: the scope of any package releases it.
const { name, lintTargets } = JSON.parse(readFileSync('package.json', 'utf8'))
const scopes = ['all', ...(lintTargets ? [name] : readdirSync('..'))]
const scope = `@(${scopes.join('|')})`

export default {
  branches: ['main', { name: 'alpha', prerelease: true }],
  tagFormat: `${name}-v\${version}`,
  plugins: [
    ['@semantic-release/commit-analyzer', {
      preset: 'conventionalcommits', // the default one ignores `!` (breaking change)
      releaseRules: [
        { release: false },
        { breaking: true, scope, release: 'major' },
        { revert: true, scope, release: 'patch' },
        { type: 'feat', scope, release: 'minor' },
        { type: 'fix', scope, release: 'patch' },
        { type: 'perf', scope, release: 'patch' }
      ]
    }],
    ['@semantic-release/release-notes-generator', {
      preset: 'conventionalcommits',
      presetConfig: { scope: scopes, scopeOnly: true }
    }],
    // rules: one npm package per linter, same version
    ...(lintTargets?.map(linter => `dist/${linter}`) ?? ['.']).map(pkgRoot => ['@semantic-release/npm', { pkgRoot }]),
    '@semantic-release/github'
  ]
}
