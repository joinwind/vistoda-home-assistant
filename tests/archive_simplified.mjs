import assert from "node:assert/strict";
import test from "node:test";

const elements = new Map();
globalThis.HTMLElement = class {};
globalThis.customElements = { get: (name) => elements.get(name),
  define: (name, element) => elements.set(name, element) };
await import("../custom_components/media_bridge/frontend/archive-tabs.js");
await import("../custom_components/media_bridge/frontend/blink-motion-recording.js");

function tabs(features) {
  const view = Object.create(elements.get("vistoda-archive-tabs").prototype);
  const nodes = new Map(), nav = { hidden: undefined };
  const node = (id) => { if (!nodes.has(id)) nodes.set(id, { hidden: false, setAttribute() {} }); return nodes.get(id); };
  Object.assign(view, { keys: ["usb", "local", "network"], labels: ["USB Blink", "Locale HA", "Backup NFS"],
    _features: features, shadowRoot: { getElementById: node, querySelector: () => nav } });
  view.render();
  return nav;
}

test("one active archive shows no tab bar, several do", () => {
  assert.equal(tabs({ usb: false, local_ha: true, nfs: false }).hidden, true);
  assert.equal(tabs({ usb: true, local_ha: true, nfs: false }).hidden, false);
});

function card(draft, labels) {
  const view = Object.create(elements.get("vistoda-blink-motion-recording").prototype);
  view._hass = { locale: { language: "it" } };
  view.$ = (id) => ({ selectedOptions: [{ textContent: labels[id] }] });
  return view._digest(draft);
}

test("the folded motion card says what is set", () => {
  const labels = { duration: "30 secondi", cooldown: "2 minuti" };
  assert.equal(card({ enabled: false, cooldown_seconds: 120 }, labels), "Disattivata");
  assert.equal(card({ enabled: true, cooldown_seconds: 120 }, labels), "Attivata · 30 secondi · pausa 2 minuti");
  assert.equal(card({ enabled: true, cooldown_seconds: 0 }, labels), "Attivata · 30 secondi");
  assert.equal(card({ enabled: true }, labels), "Attivata · 30 secondi");
});
