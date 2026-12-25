import { eslintCompatPlugin } from '@oxlint/plugins'
import rule from './rule.js'

export default eslintCompatPlugin({
  meta: { name: 'no-commented-code' },
  rules: { 'no-commented-code': rule }
})
