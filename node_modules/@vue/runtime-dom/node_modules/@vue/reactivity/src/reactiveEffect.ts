import { activeEffect, trackEffect, triggerEffects } from "./effect";
let targetMap = new Map();

export const createDep = (cleanFn, key) => {
    let dep = new Map() as any;
    dep.cleanFn = cleanFn;
    dep.key = key;
    return dep;

}

export function track(target, key) {
    if (activeEffect) {
        let depsMap = targetMap.get(target);
        if (!depsMap) {
            targetMap.set(target, (depsMap = new Map()));
        }
        let dep = depsMap.get(key);
        if (!dep) {
            depsMap.set(key, (dep = createDep(() => depsMap.delete(key), key)))
        }
        trackEffect(activeEffect, dep);
    }
}

export function trigger(target, key, value, oldValue) {
    let depsMap = targetMap.get(target);
    if (!depsMap) {
        return;
    }
    const dep = depsMap.get(key); 
    if (dep) {
        triggerEffects(dep);
    }

}