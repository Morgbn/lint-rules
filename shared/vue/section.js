import { unwrapTypeCast, isCallExpression } from './node.js'
import { DECLARE_LIST, LIFECYCLE_LIST, WATCHER_LIST } from './constant.js'

export function getSection (node) {
  switch (node.type) {
    case 'ImportDeclaration':
      return null
    case 'ClassDeclaration':
      return 'class'
    case 'TSTypeAliasDeclaration':
    case 'TSInterfaceDeclaration':
      return 'type'
    case 'VariableDeclaration':
      return getVariableDeclarationSection(node)
    case 'FunctionDeclaration':
      return 'functions'
    case 'ExportNamedDeclaration':
      return ['TSTypeAliasDeclaration', 'TSInterfaceDeclaration'].includes(node.declaration?.type) ? 'type' : 'unknowns'
    case 'ExpressionStatement':
      if (isCallExpression(node.expression)) {
        const section = getCallExpressionSection(node.expression.callee.name)
        if (section) return section
      }
      return 'unknowns'
    default:
      return 'unknowns'
  }
}

function getVariableDeclarationSection (node) {
  const declaration = node.declarations[0]

  if (declaration && declaration.init) {
    const initNode = unwrapTypeCast(declaration.init)

    if (
      initNode.type === 'FunctionExpression'
      || initNode.type === 'ArrowFunctionExpression'
    ) {
      return 'arrow-functions'
    } else if (isCallExpression(initNode)) {
      const section = getCallExpressionSection(initNode.callee.name)

      if (section) return section
    }
  }

  return 'plainVars'
}

function isComposable (calleeName) {
  return (calleeName === 'extractStore') || (calleeName.startsWith('use'))
}

function getCallExpressionSection (calleeName) {
  if (calleeName === 'definePageMeta') return 'definePageMeta'
  if (calleeName === 'withDefaults') return 'withDefaults'
  if (calleeName === 'defineProps') return 'defineProps'
  if (calleeName === 'defineEmits') return 'defineEmits'
  if (calleeName === 'defineExpose') return 'defineExpose'
  if (calleeName === 'defineSlots') return 'defineSlots'
  if (calleeName === 'defineModel') return 'defineModel'
  if (calleeName === 'defineOptions') return 'defineOptions'
  if (calleeName === 'useEventListener') return 'useEvent'
  if (calleeName === 'useResizeObserver') return 'useEvent'
  if (calleeName === 'inject') return 'inject-provide'
  if (calleeName === 'provide') return 'inject-provide'
  if (DECLARE_LIST.includes(calleeName)) return 'reactiveVars'
  if (isComposable(calleeName)) return 'composables'
  if (calleeName === 'computed' || calleeName === 'computedAsync') return 'computed'
  if (WATCHER_LIST.includes(calleeName)) return 'watchers'
  if (LIFECYCLE_LIST.includes(calleeName)) return 'lifecycle'

  return null
}
