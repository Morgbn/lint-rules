import { testRule } from '../../../shared/test.js'

const errors = [{ messageId: 'noRecursion' }]

await testRule({
  valid: [
    'function a () { b() }',
    'const a = () => [1].map(a => a)',
    'const o = { get: () => get() }'
  ],
  invalid: [
    { code: 'function a (n: number) { return n ? a(n - 1) : 0 }', errors },
    { code: 'const a = () => a()', errors },
    { code: 'class A { run () { this.run() } }', errors }
  ]
})
