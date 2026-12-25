import { eslintCompatPlugin } from '@oxlint/plugins'
import rule from './rule.js'

export default eslintCompatPlugin({
  meta: { name: 'vue-declaration-order' },
  rules: { 'vue-declaration-order': rule }
})
