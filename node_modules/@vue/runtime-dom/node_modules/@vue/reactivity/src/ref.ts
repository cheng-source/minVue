import { isObject } from "@vue/shared/src";
import { reactive } from "./reactivity";
import { activeEffect, trackEffect, triggerEffects } from "./effect";
import { createDep } from "./reactiveEffect";

export function ref(value) {
    return createRef(value);
}

function createRef(value) {
    return new RefImpl(value);
}

class RefImpl {
    __v_isRef = true;
    _value;
    constructor(public rawValue) {
        this._value = toReactive(rawValue);
    }
    get value() {
        trackRefValue(this);
        return this._value;
    }
    set value(newValue) {
        this.rawValue = newValue;
        this._value = newValue;
        triggerRefValue(this);
    }   
}

function toReactive(value) {
    return isObject(value) ? reactive(value) : value;
}

export function trackRefValue(ref) {
    if (activeEffect) {
        trackEffect(activeEffect, (ref.dep = ref.dep || createDep(() => (ref.dep = undefined), "undefined")))
    }
}
export function triggerRefValue(ref) {
    let dep = ref.dep;
    if (dep) {
        triggerEffects(dep);
    }
}

class ObjectRefImpl {
    public __v_isRef = true;
    constructor(public _object, public _key) {}
    get value() {
        return this._object[this._key]
    }
    set value(newValue) {
        this._object[this._key] = newValue;
    }
}

export const toRef = (object, key) => {
    return new ObjectRefImpl(object, key)
}

export const toRefs = (object) => {
    const res = {};
    for (let key in object) {
        res[key] = toRef(object, key);
    }
    return res;
}

export const proxyRefs = (objectWithRef) => {
    return new Proxy(objectWithRef, {
        get(target, key, receiver) {
            let r = Reflect.get(target, key, receiver);
            return r.__v_isRef ? r.value : r;
        },
        set(target, key, value, receiver) {
            const oldValue = target[key];
            if(oldValue.__v_isRef) {
                oldValue.value = value;
            } else {
                return Reflect.set(target, key, value, receiver);
            }
        }
    }
    )
}

export function isRef(value) {
    return value && value.__v_isRef;
}