import { eslintCompatPlugin } from '@oxlint/plugins'
import rule from './rule.js'

export default eslintCompatPlugin({
  meta: { name: 'no-recursive-calls' },
  rules: { 'no-recursive-calls': rule }
})
