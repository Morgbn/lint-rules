import { testRule } from '../../../shared/test.js'

const errors = [{ messageId: 'noChain' }]

await testRule({
  valid: ['a.map(f)', 'a.filter(f).length', 'a.reduce(f, []).map(g)'],
  invalid: [
    { code: 'a.filter(f).map(g)', errors },
    { code: 'a.filter(f).flatMap(g)', errors },
    { code: 'a?.map(f).filter(g)', errors },
    { code: '[...a.filter(f)].map(g)', errors }
  ]
})
