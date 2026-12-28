import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import { parseHTML } from "linkedom";

const tick = () => new Promise(resolve => setImmediate(resolve));
const text = node => [...node.children].map(child => child.textContent).join(" ");
async function setup(snapshot, fail = false) {
  const { window } = parseHTML("<html><body></body></html>");
  const context = vm.createContext({ window, document: window.document, HTMLElement: window.HTMLElement, customElements: window.customElements, console });
  vm.runInContext(await readFile(new URL("../custom_components/modes_plus/frontend/modes-plus.js", import.meta.url), "utf8"), context);
  const calls = [], wsCalls = [];
  const hass = {
    states: {}, user: { is_admin: true },
    callWS: async message => {
      wsCalls.push(message);
      if (message.type === "modes_plus/create_group") {
        snapshot.groups.push(message.name);
        return { name: message.name };
      }
      return structuredClone(snapshot);
    },
    callService: async (...args) => { calls.push(args); if (fail) throw new Error("Device command rejected"); },
  };
  const panel = window.document.createElement("modes-plus-panel");
  window.document.body.append(panel);
  panel.hass = hass;
  await tick();
  return { window, panel, hass, calls, wsCalls };
}
function snapshot() {
  const mode = (id, name, group, priority, active = null) => ({ id, name, group, priority, effects: {}, values: {}, active });
  const active = { since: "2026-10-31T12:00:00Z", source: "automation", until: null };
  return {
    groups: ["Calendar", "Presence", "Safety"],
    modes: [mode("shabbat", "Shabbat", "Calendar", 50, active), mode("home", "Home", "Presence", 10, active), mode("away", "Away", "Presence", 10), mode("alert", "Missile Alert", "Safety", 100)],
    effects: {}, values: {}, errors: {}, history: [],
  };
}
function choose(panel, control, label) {
  if (control === "group") {
    const group = [...panel.shadowRoot.querySelectorAll(".ha-plus-collection-item")]
      .find(button => button.textContent === label);
    assert.ok(group, `Missing group: ${label}`);
    group.click();
    return;
  }
  const trigger = panel.shadowRoot.querySelector(`[data-control="${control}"]`);
  trigger.click();
  assert.equal(trigger.getAttribute("aria-expanded"), "true");
  const option = [...trigger.parentElement.querySelectorAll('[role="option"]')].find(node => node.textContent === label);
  assert.ok(option, `Missing ${control} option: ${label}`);
  option.click();
}
function apply(panel) {
  [...panel.shadowRoot.querySelectorAll("button")].find(node => node.textContent === "Apply").click();
}

test("select group, mode, duration; apply one request with no separate toggles", async () => {
  const { panel, calls } = await setup(snapshot());
  assert.match(text(panel.shadowRoot), /Groups/);
  assert.equal(panel.shadowRoot.querySelector("label[for=group-navigation]").textContent, "Groups");
  assert.equal(panel.shadowRoot.querySelector('[role="switch"]'), null);
  choose(panel, "group", "Safety");
  choose(panel, "mode", "Missile Alert");
  choose(panel, "duration", "2 hours");
  apply(panel);
  await tick();
  assert.equal(calls[0][0], "modes_plus");
  assert.equal(calls[0][1], "select");
  assert.equal(calls[0][2].group, "Safety");
  assert.equal(calls[0][2].mode_id, "alert");
  assert.equal(calls[0][2].duration, 120);
});

test("group heading connects active setting to inactive chips; None clears group", async () => {
  const { panel, calls } = await setup(snapshot());
  choose(panel, "group", "Presence");
  const presence = [...panel.shadowRoot.querySelectorAll(".group")].find(card => card.querySelector("h3").textContent === "Presence");
  assert.equal(presence.querySelector(".group-state").textContent, "Home");
  assert.equal(presence.querySelector('.chip[aria-label="Away: inactive"]').textContent, "Away");
  choose(panel, "mode", "None · normal behavior");
  apply(panel);
  await tick();
  assert.equal(calls[0][2].group, "Presence");
  assert.equal(calls[0][2].mode_id, "");
});

test("custom dropdown supports keyboard open/escape and refresh is icon-only", async () => {
  const { window, panel } = await setup(snapshot());
  const trigger = panel.shadowRoot.querySelector('[data-control="mode"]');
  const event = new window.Event("keydown", { bubbles: true, cancelable: true });
  event.key = "ArrowDown";
  trigger.dispatchEvent(event);
  assert.equal(trigger.getAttribute("aria-expanded"), "true");
  const escape = new window.Event("keydown", { bubbles: true });
  escape.key = "Escape";
  trigger.dispatchEvent(escape);
  assert.equal(trigger.getAttribute("aria-expanded"), "false");
  const refresh = panel.shadowRoot.querySelector('[aria-label="Refresh"]');
  assert.equal(refresh.textContent, "");
  assert.equal(refresh.querySelector("ha-icon").getAttribute("icon"), "mdi:refresh");
});

test("failed actions remain visible after refreshing state", async () => {
  const { panel } = await setup(snapshot(), true);
  apply(panel);
  await tick();
  assert.match(panel.shadowRoot.querySelector('[role="alert"]').textContent, /Device command rejected/);
  assert.equal([...panel.shadowRoot.querySelectorAll("button")].find(node => node.textContent === "Apply").disabled, false);
});

test("mode and group names are text, never HTML", async () => {
  const data = snapshot();
  data.modes[0].name = '<img src=x onerror="alert(1)">';
  const { panel } = await setup(data);
  assert.equal(panel.shadowRoot.querySelector("main img"), null);
  assert.match(text(panel.shadowRoot), /<img src=x/);
});

test("card filters include the whole exclusive group so active settings stay visible", async () => {
  const { window, hass } = await setup(snapshot());
  const card = window.document.createElement("modes-plus-card");
  assert.throws(() => card.setConfig({ modes: "alert" }), /list of mode IDs/);
  card.setConfig({ modes: ["away"], title: "My modes" });
  window.document.body.append(card);
  card.hass = hass;
  await tick();
  assert.deepEqual([...card.shadowRoot.querySelectorAll("h3")].map(node => node.textContent), ["Presence"]);
  assert.match(text(card.shadowRoot), /Home/);
  assert.match(text(card.shadowRoot), /Away/);
  assert.doesNotMatch(text(card.shadowRoot), /Shabbat/);
});

test("load failures recover and device failures remain visible in the card", async () => {
  const data = snapshot();
  const { panel, hass, window } = await setup(data);
  const callWS = hass.callWS;
  hass.callWS = async () => { throw new Error("Disconnected"); };
  await panel._refresh();
  assert.match(panel.shadowRoot.querySelector('[role="alert"]').textContent, /Disconnected/);
  hass.callWS = callWS;
  await panel._refresh();
  assert.equal(panel.shadowRoot.querySelector('[role="alert"]'), null);
  data.errors = { "light.shelter": "Device unavailable" };
  const card = window.document.createElement("modes-plus-card");
  card.setConfig({});
  window.document.body.append(card);
  card.hass = hass;
  await tick();
  assert.match(card.shadowRoot.querySelector('[role="alert"]').textContent, /device actions need attention/);
});

test("legacy independent modes keep distinct selectors and send a scoped identity", async () => {
  const data = snapshot();
  data.modes.forEach(mode => { mode.group = ""; });
  data.groups = [];
  const { panel, calls } = await setup(data);
  choose(panel, "group", "Missile Alert");
  choose(panel, "mode", "Missile Alert");
  apply(panel);
  await tick();
  assert.equal(calls[0][2].group, "");
  assert.equal(calls[0][2].standalone_mode_id, "alert");
});

test("group creation is offered to admins and keeps empty groups selectable", async () => {
  const { panel, wsCalls } = await setup(snapshot());
  const form = panel.shadowRoot.querySelector(".create-group form");
  form.querySelector("input").value = "Daily rhythm";
  form.dispatchEvent(new panel.ownerDocument.defaultView.Event("submit", { cancelable: true }));
  await tick();
  assert.ok(wsCalls.some(message => message.type === "modes_plus/create_group" && message.name === "Daily rhythm"));
  assert.match(text(panel.shadowRoot), /No modes yet/);
  assert.equal(panel.shadowRoot.querySelector('[data-control="mode"]').disabled, true);
});

test("registered monochrome logo matches the supplied SVG asset", async () => {
  const { window } = await setup(snapshot());
  const icon = await window.customIcons["modes-plus"].getIcon("logo");
  const svg = await readFile(new URL("../custom_components/modes_plus/brand/icon-monochrome.svg", import.meta.url), "utf8");
  assert.equal(icon.viewBox, "0 0 513 512");
  assert.ok(svg.includes(`d="${icon.path}"`));
});

test("panel uses shared collection styles and compact card uses the shared app stylesheet", async () => {
  const { appStyles, collectionLayoutStyles } = await import("@ha-plus/ui");
  const { window, panel, hass } = await setup(snapshot());
  const card = window.document.createElement("modes-plus-card");
  window.document.body.append(card);
  card.hass = hass;
  await tick();
  for (const view of [panel, card]) {
    assert.equal([...view.shadowRoot.children].filter(node => node.localName === "style").length, 1);
    const css = view.shadowRoot.querySelector("style").textContent;
    if (view === panel) assert.ok(css.startsWith(appStyles + collectionLayoutStyles));
    else assert.ok(css.startsWith(appStyles));
    assert.equal(view.shadowRoot.querySelector("[style]"), null);
    assert.ok(view.shadowRoot.querySelector(".ha-plus-form-grid"));
    assert.ok(view.shadowRoot.querySelector(".ha-plus-card-grid"));
  }
});

test("mobile group selector updates the active sidebar row and mode controls", async () => {
  const { panel, window } = await setup(snapshot());
  const picker = panel.shadowRoot.querySelector("#group-navigation");
  picker.querySelector('option[value="group:Safety"]').selected = true;
  picker.dispatchEvent(new window.Event("change"));
  assert.equal(panel.shadowRoot.querySelector('.ha-plus-collection-item[aria-current="page"]').textContent, "Safety");
  assert.equal(panel.shadowRoot.querySelector(".group h3").textContent, "Safety");
});

test("group drafts survive refresh and narrow-layout changes", async () => {
  const { panel, window } = await setup(snapshot());
  const input = panel.shadowRoot.querySelector('[name="group_name"]');
  input.value = "Quiet evenings";
  input.dispatchEvent(new window.Event("input"));
  const details = input.closest("details");
  details.open = true;
  details.dispatchEvent(new window.Event("toggle"));
  panel.narrow = true;
  assert.equal(panel.shadowRoot.querySelector('[name="group_name"]'), input);
  await panel._refresh();
  assert.equal(panel.shadowRoot.querySelector('[name="group_name"]').value, "Quiet evenings");
  assert.equal(panel.shadowRoot.querySelector('.create-group').open, true);
});

test("dashboard chips toggle individual modes and support read-only display", async () => {
  const { window, hass, calls } = await setup(snapshot());
  const card = window.document.createElement("modes-plus-card");
  card.setConfig({ chips_only: true, modes: ["home","away"] });
  window.document.body.append(card);
  card.hass = hass;
  await tick();
  card.shadowRoot.querySelector('[aria-pressed="false"]').click();
  await tick();
  card.shadowRoot.querySelector('[aria-pressed="true"]').click();
  await tick();
  assert.deepEqual(calls.map(c => [c[1], c[2].mode_id]), [["activate","away"],["deactivate","home"]]);
  card.setConfig({read_only:true});
  assert.equal(card.shadowRoot.querySelectorAll("button").length,0);
  assert.equal(card.shadowRoot.querySelectorAll(".chip").length,4);
});

test("six cards, native editor, selector, history and winning values", async () => {
  const data=snapshot();
  data.modes[0].next_deactivation="2032-01-01T16:00:00Z";
  data.modes[0].values={volume:50};
  data.values={volume:{mode_id:"alert",value:10}};
  data.modes[3].active=data.modes[0].active;
  const {window,hass,calls}=await setup(data);
  window.loadCardHelpers=async()=>({createCardElement(config){
    const node=window.document.createElement("div");
    node.textContent=config.type+" "+config.entities.join(",");
    return node;
  }});
  for (const m of data.modes) {
    const entity_id="switch."+m.id;
    hass.states[entity_id]={entity_id,attributes:{mode_id:m.id}};
  }
  const create=async (type,entities=[])=>{
    const card=window.document.createElement("modes-plus-"+type);
    const config={type:"custom:"+card.localName,entities,countdown:true};
    card.setConfig(config);
    window.document.body.append(card);
    card.hass=hass;
    await tick();
    const editor=card.constructor.getConfigElement();
    editor.setConfig(config);
    editor.hass=hass;
    assert.ok(editor.querySelector("ha-form").schema.some(item=>item.name==="entities"));
    return card.shadowRoot;
  };
  const chip=await create("chip",["switch.shabbat"]);
  assert.equal(chip.querySelectorAll(".chip").length,1);
  assert.ok(chip.querySelector("[data-deadline]"));
  const selector=await create("selector",["switch.home"]);
  [...selector.querySelectorAll("button")].find(b=>b.textContent==="Away").click();
  await tick();
  assert.equal(calls[0][2].mode_id,"away");
  assert.equal(calls[0][2].group,"Presence");
  assert.match(text(await create("upcoming")),/Shabbat · Off/);
  assert.doesNotMatch(text(await create("active")),/Away/);
  assert.match(text(await create("detail",["switch.shabbat"])),/Missile Alert supplies 10/);
  assert.match(text(await create("history")),/history-graph switch.shabbat/);
});
