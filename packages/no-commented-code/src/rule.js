import * as parser from '@typescript-eslint/parser'
import sonarjs from 'eslint-plugin-sonarjs'

const rule = sonarjs.rules['no-commented-code']

/** sonarjs/no-commented-code reports nothing under oxlint, which exposes no `languageOptions.parser`: provide it */
export default {
  meta: rule.meta,
  createOnce: context => rule.create(Object.create(context, { languageOptions: { value: { parser } } }))
}
