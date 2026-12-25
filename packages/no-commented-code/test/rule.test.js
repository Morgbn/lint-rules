import { testRule } from '../../../shared/test.js'

await testRule({
  valid: ['// retry once, the API sometimes drops the first call\nfoo()'],
  invalid: [{ code: '// const a = foo(1);\n// if (a) { bar(a); }\nfoo()', errors: 1 }]
})
