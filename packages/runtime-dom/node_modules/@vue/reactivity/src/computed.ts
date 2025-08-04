import { isFunction } from "@vue/shared/src";
import { ReactiveEffect } from "./effect";
import { trackRefValue, triggerRefValue } from "./ref";


class ComputedRefImpl {
    public _value;
    public effect;
    constructor(getter, public setter) {
        this.effect = new ReactiveEffect(
            () => getter(this._value),
            () => {
                triggerRefValue(this);
            }
        )
    }
    get value() {
        if (this.effect.dirty) {
            this._value = this.effect.run();
            trackRefValue(this);
        }
        return this._value;
    }
    set value(v) {
        this.setter(v);
    }
}

export function computed(getterOrOptions) {
    // debugger
    let onlyGetter = isFunction(getterOrOptions);
    let getter, setter;
    if (onlyGetter) {
        getter = getterOrOptions;
        setter = () => {}
    } else {
        getter = onlyGetter.get;
        setter = onlyGetter.set;
    }
    return new ComputedRefImpl(getter, setter);
}