import { DirtyLevels } from "./constants";

export function effect(fn, options? ) {

    const _effect = new ReactiveEffect(fn, () => {
        _effect.run();
    });
    _effect.run();
    Object.assign(_effect, options);
    const runner = _effect.run.bind(_effect);
    runner._effect = _effect;
    return runner;
}

export let activeEffect;

const preCleanEffect = (effect) => {
    effect._depsLength = 0;
    effect._trackId++;
}

const cleanDepEffect = (dep, effect) => {
    dep.delete(effect);
    if (dep.size === 0) {
        dep.cleanFn();
    }
}

const postCleanEffect = (effect) => {
    if (effect.deps.length > effect._depsLength) {
        for (let i = effect._depsLength; i < effect.deps.length; i++) {
            cleanDepEffect(effect.deps[i], effect);
        }
        effect.deps.length = effect._depsLength;
    }
}

export class ReactiveEffect {
    _trackId = 0;
    _running = 0;
    deps = [];
    _depsLength = 0;
    _dirtyLevel = DirtyLevels.Dirty;
    public active = true;
    constructor(public fn, public scheduler) {

    }
    public get dirty() {
        return this._dirtyLevel === DirtyLevels.Dirty;
    }
    public set dirty(v) {
        this._dirtyLevel = v ? DirtyLevels.Dirty : DirtyLevels.NoDirty;
    }
    run() {
        this._dirtyLevel = DirtyLevels.NoDirty;
        if (!this.active) {
            return this.fn();
        }
        let lastEffect = activeEffect;
        try {
            activeEffect = this;
            preCleanEffect(this);
            this._running = 1;
            return this.fn();
        } finally {
            this._running = 0
            postCleanEffect(this);
            activeEffect = lastEffect;
        }
    }
    stop() {
        if (this.active) {
            this.active = false;
            preCleanEffect(this);
            postCleanEffect(this);
        }
        
    }
}

export const trackEffect = (effect, dep) => {
    
    if (effect._trackId !== dep.get(effect)) {
        dep.set(effect, effect._trackId);

        let oldDep = effect.deps[effect._depsLength];
        if (oldDep !== dep) {
            if (oldDep) {
                cleanDepEffect(oldDep,effect);
            }
            effect.deps[effect._depsLength++] = dep;
        } else {
            effect._depsLength++;
        }
    }
    // effect.deps[effect._depsLength++] = dep; 

}

export const triggerEffects = (dep) => {
    for (const effect of dep.keys()) {
        if (effect._dirtyLevel < DirtyLevels.Dirty) {
            effect._dirtyLevel = DirtyLevels.Dirty;
        }
        if (!effect._running) {
            if (effect.scheduler) {  
                effect.scheduler();
            }
        }

    }
}