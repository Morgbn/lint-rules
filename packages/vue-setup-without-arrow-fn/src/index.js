import { eslintCompatPlugin } from '@oxlint/plugins'
import rule from './rule.js'

export default eslintCompatPlugin({
  meta: { name: 'vue-setup-without-arrow-fn' },
  rules: { 'vue-setup-without-arrow-fn': rule }
})
