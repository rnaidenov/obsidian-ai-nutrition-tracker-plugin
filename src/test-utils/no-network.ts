export const NETWORK_BLOCKED_MESSAGE = 'Network call blocked in tests';

(globalThis as any).fetch = (input: any) => {
  const url = typeof input === 'string' ? input : input?.url ?? String(input);
  throw new Error(`${NETWORK_BLOCKED_MESSAGE}: fetch(${url})`);
};

for (const name of ['http', 'https']) {
  const mod = require(name);
  for (const method of ['request', 'get']) {
    mod[method] = () => {
      throw new Error(`${NETWORK_BLOCKED_MESSAGE}: ${name}.${method}`);
    };
  }
}
