import { proxyRefs, reactive } from "@vue/reactivity";
import { hasOwn, isFunction } from "@vue/shared";
import { ShapeFlags } from "packages/shared/src/shapeFlags";

export function createComponentInstance(vnode, parent) {
  const instance = {
    data: null,
    isMounted: false,
    subTree: null,
    vnode,
    update: null,
    attrs: {},
    props: {},
    slots: {},
    propsOptions: vnode.type.props,
    component: null,
    proxy: null,
    setupState: null,
    parent,
    provides: parent ? parent.provides : Object.create(null),
    ctx: {}, // 如果时keepAlive组件，就将dom api放入到这个属性上
  };
  return instance;
}

const initProps = (instance, rawProps) => {
  const props = {};
  const attrs = {};
  const propsOptions = instance.propsOptions || {};
  if (rawProps) {
    for (let key in rawProps) {
      const value = rawProps[key];
      if (key in propsOptions) {
        props[key] = value; // props不需要深度代理，组件不能更改props
      } else {
        attrs[key] = value;
      }
    }
  }
  instance.props = reactive(props);
  instance.attrs = attrs;
};

const initSlots = (instance, children) => {
  if (instance.vnode.shapeFlag & ShapeFlags.SLOTS_CHILDREN) {
    instance.slots = children;
  } else {
    instance.slots = {};
  }
};

const publicProperty = {
  $attrs: (instance) => instance.attrs,
  $slots: (instance) => instance.slots,
};

const handler = {
  get(target, key) {
    const { data, props, setupState } = target;
    if (data && hasOwn(data, key)) {
      return data[key];
    } else if (props && hasOwn(props, key)) {
      return props[key];
    } else if (setupState && hasOwn(setupState, key)) {
      return setupState[key];
    }
    const getter = publicProperty[key];
    if (getter) {
      return getter(target);
    }
  },
  set(target, key, value) {
    const { data, props } = target;
    if (data && hasOwn(data, key)) {
      data[key] = value;
    } else if (props && hasOwn(props, key)) {
      //   return props[key];
      console.warn("props are readonly");
      return false;
    }
    return true;
  },
};

export function setupComponent(instance) {
  const { vnode } = instance;

  // 赋值属性
  initProps(instance, vnode.props);

  initSlots(instance, vnode.children);

  //   赋值代理对象
  instance.proxy = new Proxy(instance, handler);

  const { data = () => {}, render, setup } = vnode.type;

  if (setup) {
    const setupContext = {
      slots: instance.proxy,
      attrs: instance.attrs,
      expose(value) {
        instance.exposed = value;
      },
      emit(event, ...payload) {
        const eventName = `on${event[0].toUpperCase() + event.slice(1)}`;
        const handler = instance.vnode.props[eventName];
        handler && handler(...payload);
      },
    };

    setCurrentInstance(instance);
    const setupResult = setup(instance.props, setupContext);
    unsetCurrentInstance();

    if (isFunction(setupResult)) {
      instance.render = setupResult;
    } else {
      instance.setupState = proxyRefs(setupResult);
    }
  }

  if (!isFunction(data)) {
    console.warn("data option must be a function");
  } else {
    //   data中可以拿到props
    instance.data = reactive(data.call(instance.proxy) || {});
  }

  if (!instance.render) {
    instance.render = render;
  }
}

export let currentInstance = null;
export const getCurrentInstance = () => {
  return currentInstance;
};
export const setCurrentInstance = (instance) => {
  currentInstance = instance;
};
export const unsetCurrentInstance = () => {
  currentInstance = null;
};
