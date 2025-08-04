import { ShapeFlags } from "packages/shared/src/shapeFlags";

export const Teleport = {
  __isTeleport: true,
  remove(vnode, unmountChildren) {
    const { shapeFlag, children } = vnode;
    if (shapeFlag & ShapeFlags.ARRAY_CHILDREN) {
      unmountChildren(children);
    }
  },
  process(n1, n2, container, anchor, parentComponent, internals) {
    let { mountChild, patchChildren, move } = internals;
    if (!n1) {
      debugger;
      const target = (n2.target = document.querySelector(n2.props.to));
      if (target) {
        mountChild(n2.children, target, parentComponent);
      }
    } else {
      patchChildren(n1, n2, n1.target, parentComponent);

      if (n2.props.to !== n1.props.to) {
        const nextTarget = document.querySelector(n2.props.to);
        n2.children.forEach((child) => move(child, nextTarget, anchor));
      }
    }
  },
};

export const isTeleport = (value) => value.__isTeleport;
