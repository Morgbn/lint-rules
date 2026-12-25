// TS-only wrappers: runtime value is `node.expression`
const TS_EXPRESSION_WRAPPERS = new Set(['TSAsExpression', 'TSTypeAssertion', 'TSSatisfiesExpression', 'TSNonNullExpression', 'TSInstantiationExpression'])

export function unwrapTypeCast (node) {
  while (node && TS_EXPRESSION_WRAPPERS.has(node.type))
    node = node.expression

  return node
}

export function isCallExpression (expression) {
  return (
    expression.type === 'CallExpression'
    && expression.callee.type === 'Identifier'
  )
}

/**
 * Extracts the name(s) from a given AST node.
 *
 * @param {ASTNode} node - The node from which to extract the name.
 * @returns {string|string[]|null} The name (or array of names) if found; otherwise, null.
 */
export function getNameFromNode (node) {
  if (!node)
    return null

  switch (node.type) {
    case 'FunctionDeclaration':
      // e.g. function foo() {}
      return node.id ? node.id.name : null

    case 'FunctionExpression':
    case 'ArrowFunctionExpression':
      // e.g. const bar = function() {} or () => {}
      // If the function expression is named, return its name.
      return node.id ? node.id.name : null

    case 'VariableDeclaration': {
      // e.g. const foo = 42, { a, b } = obj;
      const names = []
      for (const declarator of node.declarations)
        if (declarator.id.type === 'Identifier') {
          names.push(declarator.id.name)
        } else if (declarator.id.type === 'ObjectPattern') {
          // Destructuring in objects: const { a, b: c, d: { d } } = obj;
          const props = [...declarator.id.properties]
          while (props.length) {
            const prop = props.pop()
            if (prop.type === 'Property' && prop.value.type === 'Identifier')
              names.push(prop.value.name)
            else if (prop.type === 'Property' && prop.value.type === 'ObjectPattern')
              props.push(...prop.value.properties)
            else if (prop.type === 'RestElement' && prop.argument.type === 'Identifier')
              names.push(prop.argument.name)
          }
        } else if (declarator.id.type === 'ArrayPattern') {
          // Destructuring in arrays: const [a, b] = arr;
          for (const element of declarator.id.elements)
            if (element && element.type === 'Identifier')
              names.push(element.name)
        }

      if (names.length === 0)
        return null

      return names.length === 1 ? names[0] : names
    }

    case 'MethodDefinition': // Class methods, e.g. class Foo { bar() {} }
    case 'Property': // Object properties, e.g. let obj = { foo: function() {} }
      if (node.key.type === 'Identifier')
        return node.key.name
      else if (node.key.type === 'Literal')
        return String(node.key.value)

      return null

    case 'ExpressionStatement':
      return (isCallExpression(node.expression) && node.expression.callee.name === 'provide')
        ? `provide-${node.expression.arguments[0].value ?? node.expression.arguments[0].name}`
        : null

    default:
      return null
  }
}

/**
 * Returns all free (external) identifier names used in the given AST node.
 * "Free" means the identifier is used inside the node but not declared in its local scope.
 * This implementation uses an explicit stack rather than recursion.
 *
 * @param {ASTNode} rootNode - The AST node to analyze.
 * @returns {string[]} Array of free identifier names.
 */
export function getExternalIdentifiers (rootNode, fnOnlyInRootExp, ctx) {
  const free = new Set()
  // Each stack item: { node: ASTNode, bound: Set<string> }
  const stack = [{ node: rootNode, bound: new Set(), fnI: 0 }]
  // Main iterative AST traversal using a stack.
  while (stack.length) {
    const { node, bound, fnI } = stack.pop()
    if (!node) continue
    switch (node.type) {
      case 'Identifier':
        if (!bound.has(node.name))
          free.add(node.name)

        break
      case 'ExpressionStatement': {
        // Unwrap the contained expression
        stack.push({ node: node.expression, bound, fnI })
        break
      }
      case 'FunctionDeclaration':
      case 'FunctionExpression':
      case 'ArrowFunctionExpression': {
        if (fnOnlyInRootExp && fnI !== 0) break
        // New scope: copy parent's bound.
        const newBound = new Set(bound)
        // Add parameters.
        if (node.params && Array.isArray(node.params))
          for (const param of node.params)
            collectPatternIterative(param, newBound)

        // For named functions, add the function name.
        if ((node.type === 'FunctionDeclaration' || node.type === 'FunctionExpression') && node.id)
          newBound.add(node.id.name)

        // Push the function body with the new scope.
        if (node.body)
          stack.push({ node: node.body, bound: newBound, fnI: fnI + 1 })

        break
      }
      case 'VariableDeclaration': {
        // For each variable declarator, add declared identifiers to the bound set,
        // then process the initializer (if any) with the updated bound.
        for (const declarator of node.declarations) {
          if (declarator.id)
            collectPatternIterative(declarator.id, bound)

          if (declarator.init)
            stack.push({ node: declarator.init, bound: bound, fnI })
        }
        break
      }
      case 'CallExpression':
      case 'NewExpression': {
        stack.push({ node: node.callee, bound })
        // Process arguments of the call
        for (const arg of node.arguments)
          stack.push({ node: arg, bound, fnI: fnI + 1 })

        break
      }
      case 'MemberExpression': {
        // Traverse .object (like `refname` in `refname.value`)
        stack.push({ node: node.object, bound, fnI })
        // If computed (like obj[prop]), traverse the property too
        if (node.computed) {
          stack.push({ node: node.property, bound, fnI })
        } else if (node.property.type === 'Identifier' && node.object.type !== 'ThisExpression') {
          // Don't add `.value`, only the base (`refname`)
          // (The .property is just a string in this case, not a reference)
        }
        break
      }
      case 'BinaryExpression':
      case 'LogicalExpression': {
        // Process both left and right operands.
        stack.push({ node: node.left, bound, fnI })
        stack.push({ node: node.right, bound, fnI })
        break
      }
      case 'ConditionalExpression': {
        // Process all three parts of a ternary expression
        stack.push({ node: node.test, bound, fnI }) // Condition (before `?`)
        stack.push({ node: node.consequent, bound, fnI }) // If true (after `?`)
        stack.push({ node: node.alternate, bound, fnI }) // If false (after `:`)
        break
      }
      case 'TemplateLiteral': {
        // Process embedded expressions inside `${}` placeholders
        for (const expr of node.expressions)
          stack.push({ node: expr, bound, fnI })

        break
      }
      case 'ObjectExpression': {
        // Traverse object properties
        for (const prop of node.properties)
          if (prop.type === 'Property') {
            if (prop.computed)
              // Computed properties need to be checked
              stack.push({ node: prop.key, bound, fnI })

            stack.push({ node: prop.value, bound, fnI })
          } else if (prop.type === 'SpreadElement') {
            // Spread properties can introduce new dependencies
            stack.push({ node: prop.argument, bound, fnI })
          }

        break
      }
      case 'ArrayExpression': {
        // Traverse array elements
        for (const elem of node.elements)
          if (elem) stack.push({ node: elem, bound, fnI })

        break
      }
      case 'SpreadElement': // ...arg
      case 'UpdateExpression': // arg++
      case 'UnaryExpression': // !arg
      case 'AwaitExpression': // await arg
        stack.push({ node: node.argument, bound, fnI })
        break

      case 'ChainExpression': // Unwrap the inner expression.
        stack.push({ node: node.expression, bound, fnI })
        break
      case 'IfStatement':
        if (node.test) stack.push({ node: node.test, bound, fnI })
        if (node.consequent) stack.push({ node: node.consequent, bound, fnI })
        if (node.alternate) stack.push({ node: node.alternate, bound, fnI })
        break
      case 'ForInStatement':
      case 'ForOfStatement': {
        const newBound = new Set(bound)
        collectPatternIterative(node.left, newBound)
        stack.push({ node: node.right, bound: newBound, fnI })
        stack.push({ node: node.body, bound: newBound, fnI })
        break
      }
      case 'AssignmentExpression': {
        // Right side gets analyzed for usage
        stack.push({ node: node.right, bound, fnI })
        // Left side may define new variables in some contexts
        // (we conservatively treat them as 'bound' here)
        collectPatternIterative(node.left, bound)
        break
      }
      case 'ImportExpression': { // import (…)
        stack.push({ node: node.source, bound, fnI }) // source can be Literal or TemplateLiteral
        break
      }
      case 'Literal': break // 'str', 10, false, …
      case 'TSModuleDeclaration': break // declare module
      case 'MetaProperty': break // import.meta
      case 'BlockStatement': break // don't go in arrow fn
      case 'TSEnumDeclaration': break // declare enum
      default:
        if (TS_EXPRESSION_WRAPPERS.has(node.type)) stack.push({ node: node.expression, bound, fnI })
        else console.warn('⚠', node.type, ctx.sourceCode.getText(node))
    }
  }

  return Array.from(free)
}

// Helper to process destructuring patterns iteratively.
function collectPatternIterative (pattern, bound) {
  const patStack = [pattern]
  while (patStack.length) {
    const current = patStack.pop()
    if (!current) continue
    switch (current.type) {
      case 'Identifier':
        bound.add(current.name)
        break
      case 'ObjectPattern':
        for (const prop of current.properties)
          // For property patterns, the value holds the declared identifier.
          if (prop.type === 'Property')
            patStack.push(prop.value)
          else if (prop.type === 'RestElement')
            patStack.push(prop.argument)

        break
      case 'ArrayPattern':
        for (const elem of current.elements)
          if (elem)
            patStack.push(elem)

        break
      case 'AssignmentPattern': // e.g., function(a = 10) {}
        patStack.push(current.left)
        break
      default:
        break
    }
  }
}

export function extractLifecycleHookName (node) {
  if (node.type === 'VariableDeclaration') {
    const declaration = node.declarations[0]

    if (declaration && declaration.init) {
      const initNode = unwrapTypeCast(declaration.init)

      return isCallExpression(initNode) ? initNode.callee.name : null
    }
  } else if (node.type === 'ExpressionStatement') {
    return isCallExpression(node.expression)
      ? node.expression.callee.name
      : null
  } else {
    return null
  }
}
