import { ShapeFlags } from "packages/shared/src/shapeFlags";
import { onMounted, onUpdated } from "../apiLifecycle";
import { getCurrentInstance } from "../component";

export const KeepAlive = {
  __isKeepAlive: true,
  props: {
    max: Number,
  },
  setup(props, { slots }) {
    const keys = new Set(); // 记录哪些组件被缓存过
    const cache = new Map(); // 缓存表
    const { max } = props;
    const instance = getCurrentInstance();

    const { move, createElement, unmount: _unmount } = instance.ctx.renderer;

    function reset(vnode) {
      let shapeFlag = vnode.shapeFlag;

      if (shapeFlag & ShapeFlags.COMPONENT_KEPT_ALIVE) {
        shapeFlag -= ShapeFlags.COMPONENT_KEPT_ALIVE;
      }
      if (shapeFlag & ShapeFlags.COMPONENT_SHOULD_KEEP_ALIVE) {
        shapeFlag -= ShapeFlags.COMPONENT_SHOULD_KEEP_ALIVE;
      }
      vnode.shapeFlag = shapeFlag;
    }

    function unmount(vnode) {
      reset(vnode);
      _unmount(vnode);
    }

    function purneCacheEntry(key) {
      keys.delete(key);

      const cached = cache.get(key);

      unmount(cached);
    }

    let pendingCacheKey = null;

    const cacheSubTree = () => {
      cache.set(pendingCacheKey, instance.subTree); // 缓存组件的虚拟节点， 里面有组件的dom元素
      console.log("🚀 ~ cacheSubTree ~ cache:", cache);
    };

    instance.ctx.activate = function (vnode, container, anchor) {
      move(vnode, container, anchor);
    };

    const storageContent = createElement("div");
    instance.ctx.deactivated = function (vnode) {
      move(vnode, storageContent, null);
    };
    onMounted(cacheSubTree);
    onUpdated(cacheSubTree);

    return (proxy) => {
      const vnode = proxy.$slots.default();

      const comp = vnode.type;

      const key = vnode.key === null ? comp : vnode.key;
      pendingCacheKey = key;

      const cacheVnode = cache.get(key);
      console.log("🚀 ~ return ~ cacheVnode:", cacheVnode);
      if (cacheVnode) {
        vnode.component = cacheVnode.component;
        vnode.shapeFlag |= ShapeFlags.COMPONENT_KEPT_ALIVE; //告诉后面的步骤不要初始化

        keys.delete(key);
        keys.add(key); //刷新缓存  LRU
      } else {
        keys.add(key);
        console.log("🚀 ~ return ~ keys.size :", keys.size > max);

        if (max && keys.size > max) {
          debugger;
          // set中的第一个元素
          purneCacheEntry(keys.values().next().value);
        }
      }
      vnode.shapeFlag |= ShapeFlags.COMPONENT_SHOULD_KEEP_ALIVE; //告诉后面的步骤不要初始化
      return vnode;
    };
  },
};

export const isKeepAlive = (value) => value.type.__isKeepAlive;
