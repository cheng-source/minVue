import { isObject } from "@vue/shared/src";
import { mutableHandlers } from "./baseHandler";
import { ReactivityFlags } from "./constants";
const reactiveMap = new WeakMap();

export function reactive(target) {
  return createReactivityObject(target);
}

function createReactivityObject(target) {
  if (!isObject(target)) {
    target;
  }
  if (target[ReactivityFlags.IS_REACTIVE]) {
    return target;
  }
  const exitsProxy = reactiveMap.get(target);
  if (exitsProxy) {
    return exitsProxy;
  }
  let proxy = new Proxy(target, mutableHandlers);
  reactiveMap.set(target, proxy);
  return proxy;
}

export function isReactive(value) {
  return !!(value && value[ReactivityFlags.IS_REACTIVE]);
}
