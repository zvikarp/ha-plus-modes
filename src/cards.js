import { el } from "@ha-plus/ui";

export const cards = {
  "modes-plus-chip": ["Mode chip", "Toggle a mode or display its state and countdown."],
  "modes-plus-selector": ["Mode selector", "Switch between modes in an exclusive group."],
  "modes-plus-detail": ["Mode details", "Show control source, schedule, overrides and effects."],
  "modes-plus-active": ["Active modes", "See which modes are on right now."],
  "modes-plus-upcoming": ["Upcoming changes", "See known activations and deactivations in order."],
  "modes-plus-history": ["Mode history", "Track mode switches using Home Assistant history."],
};

export function modeSwitches(hass) {
  return Object.values(hass.states).filter(state => state.entity_id?.startsWith("switch.") && state.attributes.mode_id);
}

export function countdown(date) {
  const min = Math.max(0, Math.ceil((Date.parse(date) - Date.now()) / 60000));
  return [min >= 1440 && Math.floor(min / 1440) + "d", min >= 60 && Math.floor(min / 60) % 24 + "h", min % 60 + "m"].filter(Boolean).join(" ");
}

// Use HA's form selectors so the editor works with renamed switches and themes.
export class ModeCardEditor extends HTMLElement {
  setConfig(config) { this.config = config; this.draw(); }
  set hass(hass) {
    this._hass = hass;
    if (this.form) this.form.hass = hass;
    else this.draw();
  }
  draw() {
    if (!this.config || !this._hass) return;
    const kind = this.config.type?.replace("custom:", "");
    const switches = modeSwitches(this._hass);
    const schema = [{ name:"title", selector:{ text:{} } }];
    const legacy = kind === "modes-plus-card";
    if (legacy) {
      schema.push({name:"modes", selector:{select:{multiple:true, options:switches.map(s=>({value:s.attributes.mode_id,label:s.attributes.friendly_name || s.entity_id}))}}});
      schema.push({name:"chips_only",selector:{boolean:{}}});
    } else {
      schema.push({ name:"entities", selector:{entity:{multiple:true, include_entities:switches.map(s=>s.entity_id),domain:"switch"}} });
    }
    if (kind === "modes-plus-history") schema.push({name:"hours_to_show",selector:{number:{min:1,max:744,mode:"box"}}});
    if (legacy || ["modes-plus-chip","modes-plus-active","modes-plus-selector"].includes(kind)) schema.push({name:"read_only", selector:{boolean:{}}});
    if (["modes-plus-chip","modes-plus-active"].includes(kind)) schema.push({name:"countdown",selector:{boolean:{}}});
    const form = this.form ||= el("ha-form");
    form.hass = this._hass;
    form.schema = schema;
    form.data = this.config;
    form.computeLabel = field => ({entities:"Mode switches (empty shows all)",modes:"Modes",title:"Title",hours_to_show:"Hours to show",read_only:"Display only",chips_only:"Chips only",countdown:"Show countdown"})[field.name];
    if (!form.parentNode) {
      form.addEventListener("value-changed", e => {
        this.config = {...this.config,...e.detail.value};
        this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:this.config}, bubbles:true, composed:true}));
      });
      this.replaceChildren(form);
    }
  }
}
