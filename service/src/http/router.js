// Routes by method and path; `:id` in a pattern matches a positive whole number and reaches the handler as a number.
const ID = '([1-9][0-9]{0,11})';

function compiled(pattern) {
  const names = [...pattern.matchAll(/:([a-z]+)/g)].map((match) => match[1]);
  return { names, expression: new RegExp(`^${pattern.replace(/:[a-z]+/g, ID)}$`) };
}

export class Router {
  constructor() {
    this.routes = [];
  }

  add(method, pattern, handler) {
    this.routes.push({ method, ...compiled(pattern), handler });
    return this;
  }

  /** { handler, params } of the route, or null. */
  match(method, path) {
    for (const route of this.routes) {
      const found = route.method === method ? route.expression.exec(path) : null;
      if (found) {
        return { handler: route.handler, params: Object.fromEntries(route.names.map((name, index) => [name, Number(found[index + 1])])) };
      }
    }
    return null;
  }
}
