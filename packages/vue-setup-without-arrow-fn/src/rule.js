import { getSection } from '../../../shared/vue/section.js'

const reCurlyEnd = /^const (?<name>\w+) = (?<async>async )?(?<rest>.*) => \{/g
const replaceCurlyEnd = '$<async>function $<name> $<rest> {\n'
const reNoCurly = /^const (?<name>\w+) = (?<async>async )?(?<rest>.*?) =>\s(?<return>[^{][\s\S]*)$/g
const replaceNoCurly = '$<async>function $<name> $<rest> {\n  return $<return>\n}'

export default {
  meta: {
    type: 'layout',
    docs: {
      description: `Forces function () {} in Vue 3 <script setup>`,
      category: 'Stylistic Issues',
      recommended: true
    },
    fixable: 'code'
  },
  createOnce (context) {
    return {
      'Program:exit' (node) {
        const sourceCode = context.sourceCode
        const nodes = node.body.filter(
          child => child.type !== 'ImportDeclaration'
        )
        if (nodes.length === 0) return

        for (const node of nodes) {
          if (node.kind == 'let' || getSection(node) !== 'arrow-functions') continue
          context.report({
            node,
            message: `arrow function '${node.declarations[0].id.name}' detected in <script setup> root`,
            fix (fixer) {
              const text = sourceCode.getText(node)
              const fixed = text.match(reCurlyEnd)
                ? text.replace(reCurlyEnd, replaceCurlyEnd)
                : text.replace(reNoCurly, replaceNoCurly)
              return fixer.replaceTextRange(node.range, fixed)
            }
          })
        }
      }
    }
  }
}
