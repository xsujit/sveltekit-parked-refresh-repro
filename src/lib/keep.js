// Stands in for a garbage collection that hasn't happened yet: keeps page A's query proxy
// reachable after the user leaves page A, until the test calls `window.letGo()`. In a real app
// the proxy lingers like this until the browser happens to collect it. (It is kept on `window`
// so that the bundler can't drop it as unused.)
export function keep(proxy) {
  if (typeof window !== 'undefined') window.keptProxy = proxy;
  return proxy;
}

if (typeof window !== 'undefined') {
  window.letGo = () => {
    delete window.keptProxy;
  };
}
