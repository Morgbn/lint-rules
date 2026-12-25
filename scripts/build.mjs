/* eslint-disable security/detect-non-literal-fs-filename */
// Builds the package of the current folder into one npm package per linter: dist/eslint and dist/oxlint
import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { build } from 'esbuild'

const { name, description, keywords, dependencies, lintTargets } = JSON.parse(readFileSync('package.json', 'utf8'))
const { repository } = JSON.parse(readFileSync('../../package.json', 'utf8'))

const LINTERS = {
  eslint: {
    peerDependencies: { eslint: '>=9' },
    usage: npmName => `\`\`\`js
// eslint.config.js
import plugin from '${npmName}'

export default [
  { plugins: { '${name}': plugin }, rules: { '${name}/${name}': 'error' } }
]
\`\`\``
  },
  oxlint: {
    peerDependencies: { oxlint: '>=1.99.0' },
    usage: npmName => `\`\`\`json
// .oxlintrc.json
{
  "jsPlugins": ["${npmName}"],
  "rules": { "${name}/${name}": "error" }
}
\`\`\``
  }
}

rmSync('dist', { recursive: true, force: true })
for (const linter of lintTargets) {
  const { peerDependencies, usage } = LINTERS[linter]
  const npmName = `${linter}-plugin-${name}`
  const outDir = `dist/${linter}`

  await build({
    entryPoints: ['src/index.js'],
    outfile: `${outDir}/index.js`,
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node22',
    packages: 'external'
  })
  writeFileSync(`${outDir}/package.json`, `${JSON.stringify({
    name: npmName,
    version: '0.0.0', // set by semantic-release
    description,
    keywords: [linter, `${linter}plugin`, `${linter}-plugin`, ...keywords],
    license: 'MIT',
    repository: repository && { ...repository, directory: `packages/${name}` },
    type: 'module',
    exports: './index.js',
    files: ['index.js'],
    engines: { node: '>=22' },
    peerDependencies,
    dependencies,
    publishConfig: { access: 'public' }
  }, null, 2)}\n`)

  const docs = existsSync('README.md') ? `\n${readFileSync('README.md', 'utf8')}` : ''
  writeFileSync(`${outDir}/README.md`, `# ${npmName}\n\n${description}.\n\n## Usage\n\n\`\`\`sh\nnpm i -D ${npmName}\n\`\`\`\n\n${usage(npmName)}\n${docs}`)
  cpSync('../../LICENSE', `${outDir}/LICENSE`)
}
