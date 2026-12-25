import { getSection } from '../../../shared/vue/section.js'
import { extractLifecycleHookName, getNameFromNode, getExternalIdentifiers } from '../../../shared/vue/node.js'
import { DEFAULT_SECTION_ORDER } from '../../../shared/vue/constant.js'

// from https://github.com/KumJungMin/eslint-vue-setup-order
export default {
  meta: {
    type: 'layout',
    docs: {
      description: `Forces declaration order in Vue 3 <script setup>`,
      category: 'Stylistic Issues',
      recommended: true
    },
    fixable: 'code',
    schema: [
      {
        type: 'object',
        properties: {
          sectionOrder: {
            type: 'array',
            items: { type: 'string' }
          },
          lifecycleOrder: {
            type: 'object',
            additionalProperties: { type: 'number' }
          }
        },
        additionalProperties: false
      }
    ]
  },
  createOnce (context) {
    return {
      'Program:exit' (node) {
        const sourceCode = context.sourceCode

        // Excludes ImportDeclaration.
        const nonImportNodes = node.body.filter(
          child => child.type !== 'ImportDeclaration'
        )
        if (nonImportNodes.length === 0) return

        const items = []
        const idToItem = Object.create(null) // map of id -> item for every id that an item provides.
        const needsDepsCheck = ['plainVars', 'reactiveVars', 'composables', 'inject-provide']
        for (let i = 0; i < nonImportNodes.length; i++) {
          const node = nonImportNodes[i]
          let section = getSection(node)
          if (section === 'lifecycle') section = extractLifecycleHookName(node) ?? 'lifecycle-unknowns'
          const idx = DEFAULT_SECTION_ORDER.indexOf(section)
          if (idx === -1) console.warn('⚠ Section not found', section)
          const text = sourceCode.getText(node)
          const lines = text.split(/\r?\n/)
          const textOrder = lines[0].length + (lines.length > 1 ? (1e6 + text.length) : 0)
          const id = getNameFromNode(node, context)
          const ids = Array.isArray(id) ? id : [id]
          const deps = (needsDepsCheck.includes(section) || section === 'unknowns') ? getExternalIdentifiers(node, true, context) : []
          const item = { node, section, lines, textOrder, sourceCode, ids, idx, deps, children: [] }
          for (const id of ids) idToItem[id] = item
          items.push(item)
        }
        // first sort
        const sortByLen = ['plainVars', 'reactiveVars', 'inject-provide', 'composables']
        const sortByName = ['functions']
        items.sort((a, b) => {
          // total order: returning 0 across sections made the result depend on input order (fix never converged)
          if (a.section !== b.section) return a.idx - b.idx
          if (sortByLen.includes(a.section)) return a.textOrder - b.textOrder
          if (sortByName.includes(a.section)) return a.ids[0].localeCompare(b.ids[0])
          return 0
        })
        const roots = new Set(items)
        for (const item of items)
          for (const dep of item.deps) {
            const parent = idToItem[dep]
            if (parent && parent.section !== 'functions' && (item.section === 'unknowns' || parent.idx >= item.idx)) { // if item appears before dep, or if unknown
              parent.children.unshift(item)
              roots.delete(item) // it's not a root anymore
            }
          }

        const sectionToRoot = Object.create(null)
        for (const item of roots)
          if (!sectionToRoot[item.section]) sectionToRoot[item.section] = [item]
          else sectionToRoot[item.section].push(item)

        const all = []
        const lineToItem = Object.create(null)
        const visited = new Set()
        const sections = DEFAULT_SECTION_ORDER.slice().reverse()
        for (const section of sections) {
          const roots = sectionToRoot[section] || []
          if (!roots.length) continue
          const grp = []
          for (const root of roots) // add root first, because children can have multiple root deps
            for (const line of getTextWithComment(root)) {
              grp.push(line)
              lineToItem[line] = root
            }

          const stack = roots.flatMap(r => r.children)
          while (stack.length) {
            const item = stack.pop()
            if (visited.has(item)) continue
            const willBeAdded = item.deps.some((id) => {
              const parent = idToItem[id]
              if (!parent || parent.section !== section) return false
              return stack.some(s => s.ids.some(id => item.ids.includes(id)))
            })
            if (willBeAdded) continue
            visited.add(item)
            for (const line of getTextWithComment(item)) {
              grp.push(line)
              lineToItem[line] = item
            }
            stack.push(...item.children)
          }
          if (all.length) all.unshift('') // empty line between sections
          all.unshift(...grp)
        }

        const start = sourceCode.getCommentsBefore(nonImportNodes[0])[0] ?? nonImportNodes[0]
        const end = sourceCode.getCommentsAfter(nonImportNodes[nonImportNodes.length - 1])[0] ?? nonImportNodes[nonImportNodes.length - 1]
        const fixRange = [start.range[0], end.range[1]]
        const originalLines = sourceCode.text.slice(fixRange[0], fixRange[1]).split(/\r?\n/)

        let lastNode = node.body[0]
        for (let i = 0; i < originalLines.length; i++) {
          const oLine = originalLines[i]
          const nLine = all[i]
          lastNode = lineToItem[nLine]?.node || lastNode
          if (oLine !== nLine) return context.report({
            node: lastNode,
            message:
              'Vue 3 <script setup> declarations are not correctly sorted, run the linter with --fix to automatically fix this.',
            fix (fixer) {
              return fixer.replaceTextRange(fixRange, all.join('\n'))
            }
          })
        }
      }
    }
  }
}

// Helpers:
function getCommentTxt (c) {
  if (c.type === 'Line') return `//${c.value}`
  if (c.type === 'Block') return `/*${c.value}*/`
  throw new Error(`Unknown comment type: ${c.type}`)
}
function getTextWithComment (item) {
  const commentLines = (comments, atLineStart) => comments.reduce((acc, c) => {
    if ((c.loc.start.column === 0) === atLineStart) acc.push(...getCommentTxt(c).split(/\r?\n/))
    return acc
  }, [])
  const cBefore = commentLines(item.sourceCode.getCommentsBefore(item.node), true)
  const [cNext, ...cAfter] = commentLines(item.sourceCode.getCommentsAfter(item.node), false)
  if (cNext) item.lines[item.lines.length - 1] += ' ' + cNext
  return [...cBefore, ...item.lines, ...cAfter]
}
