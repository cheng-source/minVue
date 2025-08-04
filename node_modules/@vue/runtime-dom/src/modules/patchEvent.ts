
function createInvokers(value) {
    const invoker = (e) => invoker.value(e);
    invoker.value = value;
    return invoker;
}

export function patchEvent(el, name, nextValue) {
    const invokers  = el._vei || (el.vei = {});
    const eventName = name.slice(2).toLowerCase();
    const existingInvokers = invokers[name];
    if (nextValue && existingInvokers) {
        return existingInvokers.value = nextValue;
    }
    if (nextValue) {
        const invoker = (invokers[name] = createInvokers(nextValue));
        return el.addEventListener(eventName, invoker);
    }
    if (existingInvokers) {
        el.removeEventListener(eventName, existingInvokers);
        invokers[name] = undefined;
    }
}