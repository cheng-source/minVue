export function isObject(value) {
  return typeof value === "object" && value !== null;
}

export function isFunction(fn) {
  return typeof fn === "function";
}

export function isString(value) {
  return typeof value === "string";
}

const hasOwnProperty = Object.prototype.hasOwnProperty;
export const hasOwn = (target, key) => hasOwnProperty.call(target, key);
