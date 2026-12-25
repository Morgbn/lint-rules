export default {
  meta: {
    type: 'problem',
    docs: {
      description: 'disallow recursive function calls',
      category: 'Possible Errors',
      recommended: true
    },
    messages: {
      noRecursion: 'Recursive call to function \'{{name}}\' is not allowed. Consider using iteration instead.'
    }
  },
  createOnce (context) {
    let functionStack

    function getCurrentFunctionName () {
      return functionStack.length > 0
        ? functionStack[functionStack.length - 1]
        : null
    }

    function enterFunction (node) {
      let name = null

      if (node.id)
        // Named function declaration or expression
        name = node.id.name
      else if (node.parent)
        // Check for variable declarator (const foo = function() {})
        // Only if it's directly assigned, not nested in object/array
        if (node.parent.type === 'VariableDeclarator'
          && node.parent.id
          && node.parent.id.type === 'Identifier')
          name = node.parent.id.name

        // Check for assignment (foo = function() {})
        else if (node.parent.type === 'AssignmentExpression'
          && node.parent.left.type === 'Identifier')
          name = node.parent.left.name

        // Check for method definition (class methods)
        else if (node.parent.type === 'MethodDefinition' && node.parent.key)
          name = node.parent.key.name || node.parent.key.value

        // Only treat object properties as named functions if they're methods,
        // not arrow functions (arrow functions in properties are anonymous)
        else if (node.parent.type === 'Property'
          && node.parent.key
          && node.type !== 'ArrowFunctionExpression')
          name = node.parent.key.name || node.parent.key.value

      functionStack.push(name)
    }

    function exitFunction () {
      functionStack.pop()
    }

    function checkForRecursion (node) {
      const currentFunction = getCurrentFunctionName()
      if (!currentFunction) return
      if ((node.callee.type === 'Identifier' // Direct call to the same function: functionName()
        && node.callee.name === currentFunction
      ) || (
        node.callee.type === 'MemberExpression' // Call on 'this': this.methodName()
        && node.callee.object.type === 'ThisExpression'
        && node.callee.property.type === 'Identifier'
        && node.callee.property.name === currentFunction
      )) context.report({ node, messageId: 'noRecursion', data: { name: currentFunction } })
    }

    return {
      before () {
        functionStack = []
      },
      FunctionDeclaration: enterFunction,
      FunctionExpression: enterFunction,
      ArrowFunctionExpression: enterFunction,
      'FunctionDeclaration:exit': exitFunction,
      'FunctionExpression:exit': exitFunction,
      'ArrowFunctionExpression:exit': exitFunction,
      CallExpression: checkForRecursion
    }
  }
}
