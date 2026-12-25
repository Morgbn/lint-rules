import { eslintCompatPlugin } from '@oxlint/plugins'
import rule from './rule.js'

export default eslintCompatPlugin({
  meta: { name: 'no-filter-map' },
  rules: { 'no-filter-map': rule }
})
