import { PatchFlags } from "packages/shared/src/patchFlags";
import { createCallExpression, NodeTypes } from "./ast";
import { parse } from "./parser";
import { TO_DISPLAY_STRING } from "./runtimeHelpers";

function transformElement(node, context) {
  if (NodeTypes.ELEMENT === node.type) {
    console.log("处理元素", node);
    return function () {};
  }
}

function isText(node) {
  return node.type === NodeTypes.INTERPOLATION || node.type === NodeTypes.TEXT;
}

function transformText(node, context) {
  if (NodeTypes.ELEMENT === node.type || node.type === NodeTypes.ROOT) {
    // 处理顺序  要等待子节点全部处理后，再赋值给父元素
    return function () {
      debugger;

      const children = node.children;

      let hasText = false;
      for (let i = 0; i < children.length; i++) {
        let child = children[i];

        let container = null;
        if (isText(children[i])) {
          hasText = true;
          for (let j = i + 1; j < children.length; j++) {
            const next = children[j];
            if (isText(next)) {
              if (!container) {
                container = children[i] = {
                  type: NodeTypes.COMPOUND_EXPRESSION,
                  children: [child],
                };
              }
              container.children.push(`+`, next);
              children.splice(j, 1);
              j--;
            } else {
              container = null;
              break;
            }
          }
        }
      }
      if (!hasText || children.length === 1) return;

      for (let i = 0; i < children.length; i++) {
        const child = children[i];
        if (isText(child) || child.type === NodeTypes.COMPOUND_EXPRESSION) {
          const args = [];
          args.push(child);
          if (child.type !== NodeTypes.TEXT) {
            args.push(PatchFlags.TEXT);
          }

          children[i] = {
            type: NodeTypes.TEXT_CALL,
            content: child,
            codegenNode: createCallExpression(context, args),
          };
        }
      }
    };
  }
}
function transformExpression(node, context) {
  if (NodeTypes.INTERPOLATION === node.type) {
    node.content.content = `_ctx.${node.content.content}`;
  }
}

function createTransformContext(root) {
  const context = {
    currentNode: root,
    parent: null,
    transformNode: [transformElement, transformText, transformExpression],
    helpers: new Map(),
    helper(name) {
      let count = context.helpers.get(name) || 0;
      context.helpers.set(name, count + 1);
      return name;
    },
  };

  return context;
}

function traverseNode(node, context) {
  context.currentNode = node;
  const transforms = context.transformNode;

  const exits = [];

  for (let i = 0; i < transforms.length; i++) {
    let exit = transforms[i](node, context);
    exit && exits.push(exit);
  }

  switch (node.type) {
    case NodeTypes.ROOT:
    case NodeTypes.ELEMENT:
      for (let i = 0; i < node.children.length; i++) {
        context.parent = node;
        traverseNode(node.children[i], context);
      }
      break;
    case NodeTypes.INTERPOLATION:
      context.helper[TO_DISPLAY_STRING];
      break;
  }
  context.currentNode = node;
  let i = exits.length;
  if (i > 0) {
    while (i--) {
      exits[i](node, context);
    }
  }
}

function transform(ast) {
  const context = createTransformContext(ast);

  traverseNode(ast, context);

  ast.helpers = [...context.helpers.keys()];
}

export function compile(template) {
  const ast = parse(template);

  transform(ast);
  debugger;
}

export { parse };
