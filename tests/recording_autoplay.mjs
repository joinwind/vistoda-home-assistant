import assert from "node:assert/strict";
import test from "node:test";

const elements = new Map();
globalThis.HTMLElement = class {};
globalThis.customElements = { get: (name) => elements.get(name),
  define: (name, element) => elements.set(name, element) };
await import("../custom_components/media_bridge/frontend/provider-recording-player.js");

// The player without its DOM: opening a recording must also start it.
function player(play) {
  const view = Object.create(elements.get("vistoda-provider-recording-player").prototype);
  const nodes = { title: {}, message: {}, video: { calls: 0, pause() {}, load() {},
    removeAttribute() {}, play() { this.calls += 1; return play(); } } };
  Object.assign(view, { _generation: 0, shadowRoot: {}, $: (id) => nodes[id], scrollIntoView() {} });
  return { view, video: nodes.video };
}
const hass = { callWS: async () => ({ path: "/signed" }), hassUrl: (path) => path };
const item = { recording_id: "abc", started_at: "2026-12-05T17:40:10Z" };
const config = { entryId: "one", provider: "blink" };

test("choosing a recording starts it without a second press", async () => {
  const { view, video } = player(() => Promise.resolve());
  assert.equal(await view.open(hass, config, item), true);
  assert.equal(video.calls, 1);
});

test("a browser that refuses autoplay still shows the player", async () => {
  const { view } = player(() => Promise.reject(new Error("NotAllowedError")));
  assert.equal(await view.open(hass, config, item), true);
  assert.equal(view.hidden, false);
});
