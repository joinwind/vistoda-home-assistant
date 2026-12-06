import assert from "node:assert/strict";
import test from "node:test";

const elements = new Map();
globalThis.HTMLElement = class {};
globalThis.customElements = { get: (name) => elements.get(name),
  define: (name, element) => elements.set(name, element) };
await import("../custom_components/media_bridge/frontend/blink-storage.js");

// The element without its DOM: only the loading behaviour is under test.
function storage(answers) {
  const view = Object.create(elements.get("vistoda-blink-storage").prototype);
  Object.assign(view, { calls: 0, _rendered: true, _busy: false, _loaded: false, _failed: false,
    _page: 1, _pageSize: 10, _cameraFilter: new Set(), _config: { entryId: "one" },
    _listManager: { configure() {} }, _render() {}, _setMessage() {} });
  view.hass = { callWS: async () => {
    const answer = answers[Math.min(view.calls++, answers.length - 1)];
    if (answer instanceof Error) throw answer;
    return answer;
  } };
  return view;
}
const settled = () => new Promise((resolve) => setImmediate(resolve));

test("a failed USB listing is not repeated on every Home Assistant update", async () => {
  const view = storage([new Error("502")]);
  await settled();
  for (let update = 0; update < 5; update += 1) { view.hass = view._hass; await settled(); }
  assert.equal(view.calls, 1);
});

test("the reload button retries, and another Blink entry loads again", async () => {
  const view = storage([new Error("502"), new Error("502"), { storages: [] }]);
  await settled();
  await view.reload();
  assert.equal(view.calls, 2);
  view.configure(view._hass, { entryId: "two" });
  await settled();
  assert.equal(view.calls, 3);
  assert.equal(view._loaded, true);
});
