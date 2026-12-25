import { testRule } from '../../../shared/test.js'

await testRule({
  valid: ['function go () {}', 'const n = [1].map(x => x)', 'let go = () => 1'],
  invalid: [{
    code: 'const go = async (a: number) => a + 1',
    output: 'async function go (a: number) {\n  return a + 1\n}',
    errors: 1
  }]
})
