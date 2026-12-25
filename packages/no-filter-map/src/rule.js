// first call → second call: both are two passes and an intermediate array, one `reduce` does it
const PAIRS = new Map([['filter', ['map', 'flatMap']], ['map', ['filter']]])

/** Method name of a call `x.name(...)` / `x?.name(...)` (also spread alone in an array: `[...x.name()]`), else `undefined` */
function calledMethod (node) {
  const spread = node?.type === 'ArrayExpression' && node.elements.length === 1 && node.elements[0]?.type === 'SpreadElement' ? node.elements[0].argument : node
  const call = spread?.type === 'ChainExpression' ? spread.expression : spread
  if (call?.type !== 'CallExpression' || call.callee.type !== 'MemberExpression' || call.callee.computed) return undefined
  return call.callee.property.name
}

export default {
  meta: {
    type: 'suggestion',
    docs: { description: 'disallow `.filter().map()`, `.filter().flatMap()`, `.map().filter()` chains: one `reduce` pass, no intermediate array' },
    messages: { noChain: '`.{{first}}().{{second}}()`: use a single `reduce` (or a loop) instead' },
    schema: []
  },
  createOnce (context) {
    return {
      CallExpression (node) {
        const second = calledMethod(node)
        const first = calledMethod(node.callee.object)
        if (PAIRS.get(first)?.includes(second))
          context.report({ node: node.callee.property, messageId: 'noChain', data: { first, second } })
      }
    }
  }
}
