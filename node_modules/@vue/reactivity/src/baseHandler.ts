import { isObject } from '@vue/shared/src';
import { ReactivityFlags } from './constants';
import {track, trigger} from './reactiveEffect'
import { reactive } from './reactivity';


export const mutableHandlers = {
    get(target, key, recevier) {
        if (key === ReactivityFlags.IS_REACTIVE) {
            return true;
        }
        track(target, key);
        let res = Reflect.get(target, key, recevier);
        if (isObject(res)) {
            return reactive(res);
        }
        return res;
    },
    set(target, key, value, recevier) {
        
        const oldValue = target[key];
        let result = Reflect.set(target, key, value, recevier);
        if (value !== oldValue) {
            trigger(target,key,value,oldValue)
        }

        return result;
    }
}
