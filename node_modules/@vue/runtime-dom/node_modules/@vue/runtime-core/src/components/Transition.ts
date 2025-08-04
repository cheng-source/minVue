import { h } from "../h";

export function Transition(props, { slots }) {
  console.log(props, slots);
  return h(BaseTransitionImpl, resolveTransitionProps(props), slots);
}
const nextFrame = (fn) => {
  requestAnimationFrame(() => {
    requestAnimationFrame(fn);
  });
};

export function resolveTransitionProps(props) {
  const {
    name,
    enterFromClass = `${name}-enter-from`,
    enterActiveClass = `${name}-enter-active`,
    enterToClass = `${name}-enter-to`,
    leaveFromClass = `${name}-leave-from`,
    leaveActiveClass = `${name}-leave-active`,
    leaveToClass = `${name}-leave-to`,
    onBeforeEnter,
    onEnter,
    onLeave,
  } = props;

  return {
    onBeforeEnter(el) {
      onBeforeEnter && onBeforeEnter(el);
      el.classList.add(enterFromClass);
      el.classList.add(enterActiveClass);
    },
    onEnter(el, done) {
      const resolve = () => {
        el.classList.remove(enterFromClass);
        el.classList.remove(enterActiveClass);
        done && done();
      };

      onEnter && onEnter(el, resolve);

      nextFrame(() => {
        el.classList.remove(enterFromClass);
        el.classList.add(enterToClass);

        if (!onEnter || onEnter.length <= 1) {
          el.addEventListener("transitionEnd", resolve);
        }
      });
    },
    onLeave(el, done) {
      const resolve = () => {
        el.classList.remove(leaveActiveClass);
        el.classList.remove(leaveToClass);
        done && done();
      };
      debugger;
      onLeave && onLeave(el, resolve);
      el.classList.add(leaveFromClass);
      document.body.offsetHeight; // 立刻绘制成黄色
      el.classList.add(leaveActiveClass);

      nextFrame(() => {
        el.classList.remove(leaveFromClass);
        el.classList.add(leaveToClass);

        if (!onLeave || onLeave.length <= 1) {
          el.addEventListener("transitionend", resolve);
        }
      });
    },
  };
}

const BaseTransitionImpl = {
  props: {
    onBeforeEnter: Function,
    onEnter: Function,
    onLeave: Function,
  },
  //TODO   有bug。此处的slots是闭包
  setup(props, { slots }) {
    return (proxy) => {
      console.log("🚀 ~ return ~ proxy.slots:", proxy.slots);

      const vnode = proxy.$slots.default && proxy.$slots.default();
      if (!vnode) {
        return;
      }
      vnode.transition = {
        beforeEnter: props.onBeforeEnter,
        enter: props.onEnter,
        leave: props.onLeave,
      };
      return vnode;
    };
  },
};
