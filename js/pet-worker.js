// Draws one pet with Furrsor's own drawing code (pet.wasm), beside the page, so that the page stays quick.
// It answers each question { id, name, args } with { id, answer }.
let x = null;
const text = line => { const b = new TextEncoder().encode(line + '\0'); new Uint8Array(x.memory.buffer, x.text(), b.length).set(b); };
const facts = count => [...new Float32Array(x.memory.buffer, x.facts(), count)];
const can = {
  async open(address) {
    const bytes = await (await fetch(address)).arrayBuffer();
    const { instance } = await WebAssembly.instantiate(bytes, { wasi_snapshot_preview1: new Proxy({}, { get: () => () => 0 }) });
    x = instance.exports; x._initialize?.(); x.share(0, 1); return true;
  },
  // Which pet it is, and how much room it needs in a move and when it sits.
  pet(line) { text(line); if (x.setPet(0) !== 1) return null; x.measure(0); const [room, sitting] = facts(2); return { room, sitting }; },
  begin() { x.begin(); },
  picture({ n, move, t, amount = 0, blend = 1, life, heading, half, yaw = 0, pitch = 0, pupils = 0 }) {
    const at = x.stage(n, move, t, amount, blend, life, heading, half, yaw, pitch, pupils);
    return new Uint8ClampedArray(x.memory.buffer, at, n * n * 4).slice();
  }
};
onmessage = async ({ data: { id, name, args } }) => {
  try { const answer = await can[name](...args); postMessage({ id, answer }, answer?.buffer ? [answer.buffer] : []); } catch (error) { postMessage({ id, error: String(error) }); }
};
