import { cpSync, globSync, rmSync } from 'node:fs'
import { build } from 'esbuild'

rmSync('dist', { recursive: true, force: true })
await build({
  // one file per plugin: oxlint loads each of them by path
  entryPoints: globSync(['src/{index,oxlint,eslint,cli}.js', 'src/plugins/*.js']),
  outdir: 'dist',
  outbase: 'src',
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node22',
  packages: 'external'
})
for (const file of globSync('*.d.ts', { cwd: 'src' })) cpSync(`src/${file}`, `dist/${file}`)
cpSync('../../LICENSE', 'LICENSE')
