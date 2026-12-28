(() => {
  // node_modules/@ha-plus/ui/src/dom.js
  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== void 0) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function icon(name) {
    const node = el("ha-icon");
    node.setAttribute("icon", name);
    return node;
  }
  function button(text, handler, disabled = false, className) {
    const registry = document.defaultView?.customElements;
    const native = registry?.get("ha-button") ? "ha-button" : registry?.get("mwc-button") ? "mwc-button" : "button";
    const node = el(native, text, className);
    node.type = "button";
    node.disabled = disabled;
    if (native === "ha-button") node.appearance = className?.split(" ").includes("primary") ? "accent" : "plain";
    if (native === "mwc-button") node.raised = Boolean(className?.split(" ").includes("primary"));
    node.addEventListener("click", () => {
      if (!node.disabled) handler();
    });
    return node;
  }

  // node_modules/@ha-plus/ui/src/native.js
  function iconButton(label, name, handler, disabled = false) {
    const node = el("ha-icon-button");
    node.label = label;
    node.setAttribute("aria-label", label);
    node.disabled = disabled;
    node.append(icon(name));
    node.addEventListener("click", () => {
      if (!node.disabled) handler();
    });
    return node;
  }
  function nativeTextField(label, value, change) {
    const node = el(customElements.get("ha-input") ? "ha-input" : "ha-textfield");
    node.label = label;
    node.placeholder = label;
    node.value = value;
    node.setAttribute("aria-label", label);
    node.addEventListener("input", () => change(node.value));
    return node;
  }
  function nativeForm(hass, schema, data, change) {
    const form = el("ha-form");
    form.hass = hass;
    form.schema = schema;
    form.data = data;
    form.computeLabel = (field) => field.label;
    form.computeHelper = (field) => field.helper;
    form.addEventListener("value-changed", (event) => {
      event.stopPropagation();
      form.data = event.detail.value;
      change(event.detail.value);
    });
    return form;
  }
  async function focusControl(control) {
    if (!control) return;
    await control.updateComplete;
    if (!control.isConnected) return;
    const inner = control.shadowRoot?.querySelector(
      "ha-selector, ha-selector-select, ha-select, ha-picker-field, ha-combo-box, ha-input, ha-textfield, input, textarea, button, [tabindex='0']"
    );
    if (inner) return focusControl(inner);
    control.focus?.();
  }

  // node_modules/@ha-plus/ui/src/styles.js
  var panelHeaderStyles = `
  .ha-plus-header {
    position: sticky;
    top: 0;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: 8px;
    height: var(--header-height, 56px);
    min-height: var(--header-height, 56px);
    padding: 0 12px;
    box-sizing: border-box;
    font-family: var(--ha-font-family-body, var(--primary-font-family, Roboto, sans-serif));
    border-bottom: 1px solid var(--divider-color, #e0e0e0);
    background: var(--app-header-background-color, var(--primary-background-color, #fafafa));
    color: var(--app-header-text-color, var(--primary-text-color, #212121));
  }
  .ha-plus-header-heading { flex: 1; min-width: 0; }
  .ha-plus-header h1 { margin: 0; font-size: 20px; font-weight: 400; line-height: 24px; overflow-wrap: anywhere; }
  .ha-plus-header-icon { width: 32px; height: 32px; object-fit: contain; flex-shrink: 0; }
  .ha-plus-header :is(ha-menu-button, ha-icon-button) { flex-shrink: 0; }
  @media (max-width: 480px) {
    .ha-plus-header { gap: 4px; padding-inline: 4px; }
    .ha-plus-header h1 { font-size: 18px; line-height: 22px; }
  }
`;
  var themeStyles = `${panelHeaderStyles}
  :host { display:block; color:var(--primary-text-color,#212121); font-family:var(--primary-font-family,var(--paper-font-body1_-_font-family,Roboto,sans-serif)); }
  *, *::before, *::after { box-sizing:border-box; }
  [hidden] { display:none !important; }
  a { color:var(--primary-color,#03a9f4); }
  ha-icon { flex-shrink:0; }
  button, input, select, textarea { font:inherit; }
  button { min-height:44px; padding:10px 16px; border:0; border-radius:var(--ha-button-border-radius,999px); background:var(--secondary-background-color,#f5f5f5); color:var(--primary-color,#03a9f4); cursor:pointer; font-weight:500; }
  button:hover { filter:brightness(.96); }
  button.primary { background:var(--primary-color,#03a9f4); color:var(--text-primary-color,#fff); }
  button.danger { color:var(--error-color,#db4437); }
  button:disabled { opacity:.5; cursor:default; }
  :is(button,input,select,textarea,a,summary,[tabindex]):focus-visible { outline:2px solid var(--primary-color,#03a9f4); outline-offset:3px; }
  .icon-button { display:grid; place-items:center; width:44px; height:44px; min-width:44px; padding:0; border-radius:50%; color:inherit; background:transparent; }
  .icon-button:hover { background:var(--secondary-background-color,#f5f5f5); }
  input:not([type=checkbox]):not([type=radio]), textarea { min-height:48px; border:1px solid var(--divider-color,#e0e0e0); border-radius:var(--ha-input-border-radius,14px); padding:10px 14px; color:var(--primary-text-color,#212121); background:var(--secondary-background-color,#f5f5f5); max-width:100%; }
  ha-card { display:block; background:var(--ha-card-background,var(--card-background-color,#fff)); color:var(--primary-text-color,#212121); border-radius:var(--ha-card-border-radius,12px); box-shadow:var(--ha-card-box-shadow,none); border:var(--ha-card-border-width,1px) solid var(--ha-card-border-color,var(--divider-color,#e0e0e0)); }
  .field { position:relative; min-width:0; }
  .field-label { display:block; margin-bottom:8px; color:var(--secondary-text-color,#727272); font-size:14px; }
  .combobox { display:flex; align-items:center; gap:8px; width:100%; justify-content:space-between; text-align:start; border:1px solid var(--divider-color,#e0e0e0); border-radius:14px; color:var(--primary-text-color,#212121); min-height:48px; padding:10px 14px; }
  .combobox span { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .listbox { position:absolute; z-index:10; inset-inline:0; top:100%; margin-top:4px; max-height:300px; overflow:auto; padding:6px; background:var(--card-background-color,#fff); border:1px solid var(--divider-color,#e0e0e0); border-radius:14px; box-shadow:var(--ha-card-box-shadow,0 4px 16px #0003); }
  .option { display:block; width:100%; text-align:start; border-radius:10px; background:transparent; color:var(--primary-text-color,#212121); white-space:normal; overflow-wrap:anywhere; }
  .option[aria-selected=true] { color:var(--primary-color,#03a9f4); background:var(--secondary-background-color,#f5f5f5); }
  .ha-plus-content { max-width:1000px; margin:auto; padding:24px; }
  .notice { padding:12px 16px; margin-bottom:16px; background:var(--secondary-background-color,#f5f5f5); border-radius:14px; overflow-wrap:anywhere; }
  .error { color:var(--error-color,#db4437); white-space:pre-wrap; }
  dialog { font:inherit; background:var(--ha-card-background,var(--card-background-color,#fff)); color:var(--primary-text-color,#212121); border:1px solid var(--divider-color,#e0e0e0); border-radius:var(--ha-dialog-border-radius,20px); padding:24px; width:420px; max-width:calc(100% - 32px); max-height:calc(100% - 32px); overflow:auto; }
  dialog::backdrop { background:#0008; }
  dialog h2 { margin:0 0 16px; font-size:1.3rem; }
  dialog p { white-space:pre-line; overflow-wrap:anywhere; }
  dialog form { display:flex; flex-wrap:wrap; justify-content:flex-end; gap:12px; margin-top:24px; }
  @media(max-width:700px) { .ha-plus-content { padding:16px; } .ha-plus-header h1 { font-size:18px; } }
`;
  var nativeStyles = `
  .ha-plus-header-heading { flex: 1; min-width: 0; }
  .ha-plus-header-heading h1 { overflow-wrap: anywhere; }
  .ha-plus-header-heading p { margin: 4px 0 0; font-size: 12px; }
  .ha-plus-dialog-message { white-space: pre-line; overflow-wrap: anywhere; padding: 8px 24px; }
  .ha-plus-dialog-actions { display: flex; flex-wrap: wrap; justify-content: end; gap: 8px; }
  ha-alert.notice { padding: 0; background: transparent; }
  ha-form.field { min-width: 0; }
  ha-dialog { --mdc-dialog-min-width: min(420px, calc(100vw - 32px)); --mdc-dialog-max-width: 560px; }
`;
  var appStyles = `${themeStyles}${nativeStyles}
  :host {
    container-type: inline-size;
  }

  h2 {
    font-size: 20px;
    font-weight: 500;
    margin: 0 0 16px;
  }

  h3 {
    font-size: 16px;
    margin: 0;
  }

  p {
    line-height: 1.5;
  }

  section {
    margin-bottom: 24px;
  }

  details {
    margin-top: 16px;
  }

  summary {
    cursor: pointer;
    padding: 8px 0;
  }

  .ha-plus-muted,
  .ha-plus-message {
    color: var(--secondary-text-color, #727272);
    font-size: 14px;
    overflow-wrap: anywhere;
  }

  .ha-plus-message {
    align-self: center;
  }

  .ha-plus-padded-card {
    padding: 20px;
    margin-bottom: 20px;
  }

  .ha-plus-row,
  .ha-plus-chips,
  .ha-plus-card-actions,
  .ha-plus-toolbar {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .ha-plus-row h3 {
    flex: 1;
  }

  .ha-plus-chips {
    margin-top: 12px;
  }

  .ha-plus-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    max-width: 100%;
    padding: 7px 12px;
    border-radius: 999px;
    background: var(--secondary-background-color, #f5f5f5);
    border: 1px solid var(--divider-color, #e0e0e0);
    font-size: 13px;
    overflow-wrap: anywhere;
  }

  .ha-plus-chip.active {
    color: var(--primary-color, #03a9f4);
    background: var(--primary-color-light, var(--secondary-background-color, #f5f5f5));
    border-color: var(--primary-color, #03a9f4);
  }

  .ha-plus-chip ha-icon {
    --mdc-icon-size: 18px;
  }

  .ha-plus-form-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr)) auto;
    align-items: end;
    gap: 12px;
  }


  .ha-plus-value {
    margin: 12px 0 4px;
    font-size: 20px;
    font-weight: 500;
  }

  .ha-plus-card-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
    gap: 16px;
  }

  .ha-plus-card-grid > ha-card {
    margin: 0;
  }

  .ha-plus-detail-row {
    padding: 12px 0;
    border-bottom: 1px solid var(--divider-color, #e0e0e0);
    overflow-wrap: anywhere;
  }

  .ha-plus-detail-row:last-child {
    border: 0;
  }

  .ha-plus-create {
    margin: 16px 0;
  }

  .ha-plus-create form {
    display: flex;
    align-items: end;
    gap: 12px;
    flex-wrap: wrap;
    margin-top: 12px;
  }

  .ha-plus-compact-content {
    padding: 16px;
  }

  .ha-plus-compact .ha-plus-form-grid {
    grid-template-columns: 1fr;
  }

  .ha-plus-compact .ha-plus-card-grid {
    display: block;
  }

  .ha-plus-compact .ha-plus-group {
    margin-bottom: 12px;
    padding: 12px;
  }

  .ha-plus-detail-card {
    overflow: hidden;
  }

  .ha-plus-card-header {
    display: grid;
    align-items: center;
    cursor: pointer;
    gap: 16px;
    grid-template-columns: 64px minmax(0, 1fr);
    padding: 20px 20px 12px;
  }

  .ha-plus-card-header h2 {
    line-height: 1.3;
    margin-bottom: 4px;
    overflow-wrap: anywhere;
  }

  .ha-plus-card-header:focus-visible {
    outline-offset: -2px;
  }

  .ha-plus-avatar {
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--secondary-background-color, #f5f5f5);
    border-radius: 50%;
    height: 64px;
    width: 64px;
    overflow: hidden;
  }

  .ha-plus-avatar img {
    height: 100%;
    width: 100%;
    object-fit: cover;
  }

  .ha-plus-avatar ha-icon {
    color: var(--primary-color, #03a9f4);
    --mdc-icon-size: 34px;
  }

  .ha-plus-status {
    font-weight: 500;
    text-transform: capitalize;
    overflow-wrap: anywhere;
  }

  [data-tone=success] {
    color: var(--success-color, #43a047);
  }

  [data-tone=warning] {
    color: var(--warning-color, #ff9800);
  }

  [data-tone=error] {
    color: var(--error-color, #db4437);
  }

  .ha-plus-description {
    color: var(--secondary-text-color, #727272);
    margin: 0;
    padding: 0 20px 16px;
    overflow-wrap: anywhere;
  }

  .ha-plus-stats {
    display: grid;
    gap: 1px;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    background: var(--divider-color, #e0e0e0);
    border-block: 1px solid var(--divider-color, #e0e0e0);
  }

  .ha-plus-stat {
    display: grid;
    align-items: center;
    grid-template-columns: 24px minmax(0, 1fr);
    gap: 10px;
    min-height: 64px;
    padding: 10px 14px;
    border: 0;
    border-radius: 0;
    background: var(--card-background-color, #fff);
    color: var(--primary-text-color, #212121);
    text-align: start;
  }

  .ha-plus-stat:hover {
    background: var(--secondary-background-color, #f5f5f5);
  }

  .ha-plus-stat ha-icon {
    color: var(--state-icon-color, #44739e);
  }

  .ha-plus-stat-label {
    color: var(--secondary-text-color, #727272);
    display: block;
    font-size: 0.78rem;
  }

  .ha-plus-stat-value {
    display: block;
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .ha-plus-card-actions {
    padding: 16px 20px 20px;
  }

  .ha-plus-feedback {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    max-width: 100%;
    position: relative;
    overflow: hidden;
  }

  button.ha-plus-feedback.success {
    background: var(--success-color, #43a047);
    opacity: 1;
    cursor: default;
  }

  .ha-plus-feedback.success::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: #fff6;
    animation: ha-plus-splash 600ms ease-out forwards;
  }

  .ha-plus-feedback.success ha-icon {
    animation: ha-plus-check-in 350ms ease-out;
  }

  .ha-plus-toolbar {
    gap: 12px;
    margin-bottom: 16px;
  }

  .ha-plus-toolbar button[aria-pressed=true] {
    background: var(--primary-color, #03a9f4);
    color: var(--text-primary-color, #fff);
  }

  .ha-plus-table {
    overflow-x: auto;
    background: var(--card-background-color, #fff);
    border: 1px solid var(--divider-color, #e0e0e0);
    border-radius: var(--ha-card-border-radius, 12px);
  }

  .ha-plus-table table {
    border-collapse: collapse;
    width: 100%;
    white-space: nowrap;
  }

  .ha-plus-table th,
  .ha-plus-table td {
    text-align: start;
    padding: 12px;
    border-bottom: 1px solid var(--divider-color, #e0e0e0);
  }

  .ha-plus-table input[type=checkbox] {
    width: 20px;
    height: 20px;
    accent-color: var(--primary-color, #03a9f4);
    cursor: pointer;
  }

  .ha-plus-text-button {
    background: transparent;
    border: 0;
    padding: 4px;
    text-align: start;
  }

  @keyframes ha-plus-splash {
    from { transform: scale(0); opacity: 1; }
    to { transform: scale(2); opacity: 0; }
  }

  @keyframes ha-plus-check-in {
    from { transform: scale(0.4); }
    to { transform: scale(1); }
  }

  @media (max-width: 700px) {
    .ha-plus-form-grid {
      grid-template-columns: 1fr 1fr;
    }

    .ha-plus-form-grid .field:first-child,
    .ha-plus-form-grid .primary {
      grid-column: 1 / -1;
    }
  }

  @container (max-width: 420px) {
    .ha-plus-stats {
      grid-template-columns: 1fr;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .ha-plus-feedback.success::after,
    .ha-plus-feedback.success ha-icon {
      animation: none;
    }

    .ha-plus-feedback.success::after {
      display: none;
    }
  }
`;

  // node_modules/@ha-plus/ui/src/preferences.js
  function haContext() {
    if (typeof window === "undefined") return void 0;
    try {
      return window.parent?.document.querySelector("home-assistant")?.hass || window.document.querySelector("home-assistant")?.hass;
    } catch {
      return void 0;
    }
  }
  function preferences(hass = haContext()) {
    const locale = hass?.locale || {};
    const language = locale.language || hass?.language || "en";
    const numberLocales = { comma_decimal: "en-US", decimal_comma: "de-DE", space_comma: "sv-SE" };
    const numberLanguage = numberLocales[locale.number_format] || (locale.number_format === "system" && typeof navigator !== "undefined" ? navigator.language : language);
    const direction = hass?.translationMetadata?.translations?.[language]?.isRTL || /^(ar|fa|he|ur)(-|$)/i.test(language) ? "rtl" : "ltr";
    const dateLocales = { DMY: "en-GB", MDY: "en-US", YMD: "sv-SE" };
    const dateLanguage = dateLocales[locale.date_format] || (locale.date_format === "system" && typeof navigator !== "undefined" ? navigator.language : language);
    const timeLanguage = locale.time_format === "system" && typeof navigator !== "undefined" ? navigator.language : language;
    const languageHour12 = new Intl.DateTimeFormat(timeLanguage, { hour: "numeric" }).resolvedOptions().hour12;
    return {
      dateLanguage,
      language,
      direction,
      numberLanguage,
      useGrouping: locale.number_format !== "none",
      timeZone: locale.time_zone === "local" ? Intl.DateTimeFormat().resolvedOptions().timeZone : hass?.config?.time_zone,
      hour12: ["12", "am_pm"].includes(locale.time_format) ? true : ["24", "twenty_four"].includes(locale.time_format) ? false : languageHour12,
      unitSystem: { ...hass?.config?.unit_system }
    };
  }
  function applyPreferences(host, hass) {
    const value = preferences(hass);
    if (host.getAttribute("dir") !== value.direction) host.setAttribute("dir", value.direction);
    if (host.getAttribute("lang") !== value.language) host.setAttribute("lang", value.language);
    return value;
  }
  function formatNumber(hass, value, options = {}) {
    const settings = preferences(hass);
    return new Intl.NumberFormat(settings.numberLanguage, { useGrouping: settings.useGrouping, ...options }).format(value);
  }
  function formatDateTime(hass, value, options = {}) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return "\u2014";
    const settings = preferences(hass);
    const dateOnly = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
    return new Intl.DateTimeFormat(settings.dateLanguage, {
      dateStyle: "medium",
      timeStyle: dateOnly ? void 0 : "short",
      timeZone: dateOnly ? "UTC" : settings.timeZone,
      hour12: settings.hour12,
      ...options
    }).format(date);
  }

  // node_modules/@ha-plus/ui/src/translations/en.json
  var en_default = {
    save: "Save",
    cancel: "Cancel",
    close: "Close",
    delete: "Delete",
    edit: "Edit",
    add: "Add",
    refresh: "Refresh",
    loading: "Loading\u2026",
    retry: "Retry",
    settings: "Settings",
    yes: "Yes",
    no: "No",
    apply: "Apply",
    confirm: "Confirm",
    more_actions: "More actions",
    dashboard_load_failed: "Home Assistant's dashboard controls could not load. Reload and try again.",
    controls_load_failed: "Home Assistant's to-do controls could not load. Reload and try again.",
    component_load_failed: "Home Assistant could not load {component}. Reload and try again."
  };

  // node_modules/@ha-plus/ui/src/localize.js
  var nativeKeys = {
    save: "ui.common.save",
    cancel: "ui.common.cancel",
    close: "ui.common.close",
    delete: "ui.common.delete",
    edit: "ui.common.edit",
    add: "ui.common.add",
    refresh: "ui.common.refresh",
    loading: "ui.common.loading",
    retry: "ui.common.retry",
    yes: "ui.common.yes",
    no: "ui.common.no",
    apply: "ui.common.apply"
  };
  function localize(hass, messages, key, values = {}) {
    const shortKey = key.replace(/^common\./, "");
    const nativeKey = nativeKeys[shortKey];
    const native = nativeKey && hass?.localize?.(nativeKey);
    const message = native && native !== nativeKey ? native : messages[key] || en_default[shortKey] || key;
    return String(message).replace(/\{([\w]+)\}/g, (match, name) => {
      if (!Object.hasOwn(values, name)) return match;
      return typeof values[name] === "number" ? formatNumber(hass, values[name]) : String(values[name]);
    });
  }

  // node_modules/@ha-plus/ui/src/ha-actions.js
  function showMoreInfo(host, entityId) {
    if (!/^[a-z_]+\.[a-z0-9_]+$/.test(entityId || "")) return false;
    const root = host || (() => {
      try {
        return window.parent.document.querySelector("home-assistant");
      } catch {
        return void 0;
      }
    })();
    if (!root) return false;
    const Event = root.ownerDocument.defaultView.CustomEvent;
    root.dispatchEvent(new Event("hass-more-info", { bubbles: true, composed: true, detail: { entityId } }));
    return true;
  }
  function integrationUrl(domain, add = false) {
    if (!/^[a-z0-9_]+$/.test(domain)) throw new TypeError("Invalid integration domain");
    return add ? `/config/integrations/dashboard/add?domain=${domain}` : `/config/integrations/integration/${domain}`;
  }
  function showToast(host, message) {
    if (!host) {
      try {
        host = window.parent.document.querySelector("home-assistant");
      } catch {
        return false;
      }
    }
    if (!host) return false;
    const Event = host.ownerDocument.defaultView.CustomEvent;
    host.dispatchEvent(new Event("hass-notification", { bubbles: true, composed: true, detail: { message } }));
    return true;
  }
  function navigate(host, path) {
    if (!path.startsWith("/") || path.startsWith("//")) throw new TypeError("Navigation must stay within Home Assistant");
    const view = host?.ownerDocument.defaultView || window.parent;
    view.history.pushState(null, "", path);
    view.dispatchEvent(new view.CustomEvent("location-changed", { detail: { replace: false } }));
  }

  // node_modules/@ha-plus/ui/src/collection-layout.js
  var collectionLayoutStyles = `
  .ha-plus-collection-layout {
    --ha-plus-collection-header-height: var(--header-height, 56px);
    display: grid;
    grid-template-columns: 256px minmax(0, 1fr);
    min-height: calc(100dvh - var(--ha-plus-collection-header-height));
  }
  .ha-plus-collection-layout.ha-plus-embedded { --ha-plus-collection-header-height: 0px; }
  .ha-plus-collection-nav {
    display: flex;
    flex-direction: column;
    position: sticky;
    top: var(--ha-plus-collection-header-height);
    height: calc(100dvh - var(--ha-plus-collection-header-height));
    box-sizing: border-box;
    padding: 12px 8px;
    border-inline-end: 1px solid var(--divider-color, #e0e0e0);
    background: var(--sidebar-background-color, var(--card-background-color, #fff));
  }
  .ha-plus-collection-items { flex: 1; overflow: auto; min-height: 0; }
  .ha-plus-collection-nav h2 { margin: 20px 16px 8px; color: var(--secondary-text-color, #727272); font-size: 12px; font-weight: 500; }
  .ha-plus-collection-item {
    display: flex; align-items: center; gap: 16px; width: 100%; min-height: 56px;
    box-sizing: border-box; padding: 8px 16px; border: 0; border-radius: 4px;
    background: transparent; color: var(--primary-text-color, #212121); text-align: start;
    font: inherit; text-decoration: none; cursor: pointer;
  }
  .ha-plus-collection-item:hover { background: var(--secondary-background-color, #f5f5f5); }
  .ha-plus-collection-item[aria-current=page] { color: var(--primary-color, #03a9f4); background: var(--ha-color-fill-primary-quiet-resting, var(--secondary-background-color, #f5f5f5)); }
  .ha-plus-collection-item:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: -2px; }
  .ha-plus-collection-name { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  .ha-plus-collection-count { color: var(--secondary-text-color, #727272); font-size: 12px; }
  .ha-plus-collection-create { padding: 16px 8px 4px; }
  .ha-plus-create-button {
    display: inline-flex; align-items: center; justify-content: center; gap: 8px;
    min-height: 40px; padding: 0 16px; border: 0; border-radius: var(--ha-button-border-radius, 999px);
    background: var(--ha-color-fill-primary-normal-resting, #d9f2fc);
    color: var(--ha-color-on-primary-quiet, var(--primary-color, #03a9f4));
    text-decoration: none; font: 500 14px var(--ha-font-family-body, var(--primary-font-family, Roboto, sans-serif)); cursor: pointer;
  }
  ha-button.ha-plus-create-button, mwc-button.ha-plus-create-button { padding: 0; background: transparent; }
  .ha-plus-collection-create .ha-plus-create-button { width: 100%; box-sizing: border-box; --ha-button-width: 100%; }
  .ha-plus-create-button:hover { background: var(--ha-color-fill-primary-normal-hover, #caebf9); }
  .ha-plus-create-button:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 3px; }
  .ha-plus-create-button ha-icon { --mdc-icon-size: 20px; }
  .ha-plus-collection-body { display: flex; flex-direction: column; min-width: 0; min-height: calc(100dvh - var(--ha-plus-collection-header-height)); }
  .ha-plus-collection-content { flex: 1; min-width: 0; width: 100%; max-width: 1000px; margin-inline: auto; padding: 24px; box-sizing: border-box; }
  .ha-plus-collection-mobile { display: none; padding: 16px; }
  .ha-plus-collection-mobile label { display: block; margin-bottom: 8px; color: var(--secondary-text-color, #727272); }
  .ha-plus-collection-mobile select { width: 100%; min-height: 48px; padding: 8px 12px; background: var(--card-background-color, #fff); color: var(--primary-text-color, #212121); border: 1px solid var(--divider-color, #e0e0e0); border-radius: 4px; font: inherit; }
  .ha-plus-collection-mobile .ha-plus-create-button { margin-top: 12px; }
  .ha-plus-collection-host { container-type: inline-size; }
  @media (max-width: 750px) {
    .ha-plus-collection-layout { display: block; }
    .ha-plus-collection-nav { display: none; }
    .ha-plus-collection-mobile { display: block; }
    .ha-plus-collection-content { padding: 0 16px 24px; }
  }
  @container (max-width: 750px) {
    .ha-plus-collection-layout { display: block; }
    .ha-plus-collection-nav { display: none; }
    .ha-plus-collection-mobile { display: block; }
    .ha-plus-collection-content { padding: 0 16px 24px; }
  }
`;
  function collectionCreateButton(label, handler, disabled = false) {
    const control = button(void 0, handler, disabled, "ha-plus-create-button");
    if (control.localName === "ha-button") control.appearance = "filled";
    const plus = icon("mdi:plus");
    if (control.localName !== "button") plus.slot = control.localName === "mwc-button" ? "icon" : "start";
    control.append(plus, document.createTextNode(label));
    return control;
  }

  // node_modules/@ha-plus/ui/src/loader.js
  var nativeComponents;
  async function loadNativeComponents(host) {
    const required = ["ha-form", "ha-checkbox", "ha-dialog", "ha-icon-button"];
    if (required.every((name) => customElements.get(name))) return;
    if (!nativeComponents) {
      nativeComponents = (async () => {
        if (!window.loadCardHelpers) {
          let resolver = host;
          while (resolver && resolver.localName !== "partial-panel-resolver") {
            resolver = resolver.parentElement || resolver.getRootNode().host;
          }
          const dashboard = Object.values(resolver?.routerOptions?.routes || {}).find((route) => route.tag === "ha-panel-lovelace");
          if (!dashboard?.load) {
            throw new Error(localize(host._hass, en_default, "dashboard_load_failed"));
          }
          await dashboard.load();
        }
        const helpers = await window.loadCardHelpers();
        const entities = helpers.createCardElement({ type: "entities", entities: [] });
        await entities.constructor.getConfigElement();
        helpers.createCardElement({ type: "todo-list", entity: "todo.ha_plus_ui" });
        let loadingTimeout;
        try {
          await Promise.race([
            customElements.whenDefined("hui-todo-list-card"),
            new Promise((_, reject) => {
              loadingTimeout = setTimeout(() => reject(new Error(localize(host._hass, en_default, "controls_load_failed"))), 15e3);
            })
          ]);
        } finally {
          clearTimeout(loadingTimeout);
        }
        for (const name of required) {
          if (!customElements.get(name)) {
            throw new Error(localize(host._hass, en_default, "component_load_failed", { component: name }));
          }
        }
      })().catch((error) => {
        nativeComponents = void 0;
        throw error;
      });
    }
    await nativeComponents;
  }

  // node_modules/@ha-plus/ui/src/footer.js
  var footerStyles = `
  .ha-plus-footer {
    display: flex;
    justify-content: center;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 24px;
    margin-top: auto;
    padding: 4px 16px;
    border-top: 1px solid var(--divider-color, #e0e0e0);
    color: var(--secondary-text-color, #727272);
    font: 14px var(--ha-font-family-body, var(--primary-font-family, Roboto, sans-serif));
  }
  .ha-plus-footer a { color: var(--primary-color, #03a9f4); text-decoration: none; min-height: 32px; display: inline-flex; align-items: center; }
  .ha-plus-footer a:hover { text-decoration: underline; }
  .ha-plus-footer a:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 4px; }
  .ha-plus-page-body { display: flex; flex-direction: column; min-height: calc(100dvh - var(--header-height, 56px)); }
  .ha-plus-page-body > main { flex: 1; width: 100%; box-sizing: border-box; }
`;
  function appFooter({ githubUrl, documentationUrl, version } = {}) {
    const footer = el("footer", void 0, "ha-plus-footer");
    footer.append(el("style", footerStyles));
    for (const [label, href] of [["GitHub", githubUrl], ["Documentation", documentationUrl]]) {
      if (!href) continue;
      const link = el("a", label);
      link.href = href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      footer.append(link);
    }
    const number = el("span", version ? `v${String(version).replace(/^v/, "")}` : "");
    number.dataset.version = "";
    footer.append(number);
    return footer;
  }

  // node_modules/@ha-plus/ui/src/index.js
  /*! @ha-plus/ui v0.3.3 | MIT | Copyright (c) 2026 HA+ contributors | https://github.com/zvikarp/ha-plus-packages/blob/main/LICENSE */
  var nextId = 0;
  function dropdown(key, label, options, value, change, disabled, hass) {
    if (document.defaultView?.customElements.get("ha-form") && hass) {
      const selected = options.findIndex((option) => option.value === value);
      const schema = [{
        name: "selected",
        label,
        required: true,
        selector: { select: { mode: "dropdown", options: options.map((option, index) => ({
          value: String(index),
          label: option.label
        })) } }
      }];
      const form = nativeForm(hass, schema, { selected: selected < 0 ? void 0 : String(selected) }, (data) => {
        const option = options.find((_, index) => String(index) === data.selected);
        if (option && !form.disabled) change(option.value);
      });
      form.disabled = Boolean(disabled);
      form.dataset.control = key;
      form.className = "field";
      return form;
    }
    const field = el("div", void 0, "field");
    const labelNode = el("span", label, "field-label");
    labelNode.id = `ha-plus-label-${++nextId}`;
    const trigger = button(void 0, () => setOpen(menu.hidden), disabled, "combobox");
    trigger.dataset.control = key;
    trigger.setAttribute("role", "combobox");
    trigger.setAttribute("aria-labelledby", labelNode.id);
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");
    trigger.append(el("span", options.find((option) => option.value === value)?.label || "Choose\u2026"), icon("mdi:chevron-down"));
    const menu = el("div", void 0, "listbox");
    menu.id = `ha-plus-list-${nextId}`;
    menu.hidden = true;
    menu.setAttribute("role", "listbox");
    menu.setAttribute("aria-labelledby", labelNode.id);
    trigger.setAttribute("aria-controls", menu.id);
    const choices = options.map((option) => {
      const item = button(option.label, () => {
        setOpen(false);
        change(option.value);
      }, false, "option");
      item.setAttribute("role", "option");
      item.setAttribute("aria-selected", String(option.value === value));
      item.tabIndex = -1;
      menu.append(item);
      return item;
    });
    function setOpen(open) {
      menu.hidden = !open;
      trigger.setAttribute("aria-expanded", String(open));
      if (open) choices[Math.max(0, options.findIndex((option) => option.value === value))]?.focus();
      else trigger.focus();
    }
    field.addEventListener("keydown", (event) => {
      const index = choices.indexOf(event.target);
      if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
        event.preventDefault();
        if (menu.hidden) setOpen(true);
        else {
          let target = 0;
          if (event.key === "End") target = choices.length - 1;
          if (event.key === "ArrowDown") target = (index + 1) % choices.length;
          if (event.key === "ArrowUp") target = (index - 1 + choices.length) % choices.length;
          choices[target]?.focus();
        }
      } else if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
      }
    });
    field.addEventListener("focusout", (event) => {
      if (!field.contains(event.relatedTarget)) {
        menu.hidden = true;
        trigger.setAttribute("aria-expanded", "false");
      }
    });
    field.append(labelNode, trigger, menu);
    return field;
  }
  function textField(label, { name, required = false, maxLength, disabled = false } = {}) {
    const registry = document.defaultView?.customElements;
    if (registry?.get("ha-input") || registry?.get("ha-textfield")) {
      const input2 = nativeTextField(label, "", () => {
      });
      if (name !== void 0) input2.name = name;
      input2.required = required;
      if (maxLength !== void 0) input2.maxLength = maxLength;
      input2.disabled = disabled;
      input2.className = "field";
      return { field: input2, input: input2 };
    }
    const field = el("label", void 0, "field");
    field.append(el("span", label, "field-label"));
    const input = el("input");
    input.type = "text";
    if (name !== void 0) input.name = name;
    input.required = required;
    if (maxLength !== void 0) input.maxLength = maxLength;
    input.disabled = disabled;
    input.autocomplete = "off";
    field.append(input);
    return { field, input };
  }
  function panelHeader(title, { hass, narrow, actions = [], subtitle, domain, iconUrl, onRefresh, refreshing = false } = {}) {
    const header = el("header", void 0, "ha-plus-header");
    const menu = el("ha-menu-button");
    menu.hass = hass;
    menu.narrow = narrow;
    const heading = el("div", void 0, "ha-plus-header-heading");
    heading.append(el("h1", title));
    if (subtitle) heading.append(el("p", subtitle, "ha-plus-muted"));
    header.append(menu);
    if (iconUrl) {
      const logo = el("img", void 0, "ha-plus-header-icon");
      logo.src = iconUrl;
      logo.alt = "";
      header.append(logo);
    }
    header.append(heading);
    if (onRefresh) header.append(iconButton(localize(hass, {}, "common.refresh"), "mdi:refresh", onRefresh, refreshing));
    header.append(...actions);
    if (domain && hass?.user?.is_admin) {
      const settings = iconButton(localize(hass, {}, "settings"), "mdi:cog", () => navigate(header, integrationUrl(domain)));
      settings.dataset.settings = "";
      header.append(settings);
    }
    return header;
  }
  function notice(message, kind = "status") {
    if (!["status", "loading", "empty", "error"].includes(kind)) {
      throw new TypeError("Unknown notice kind");
    }
    const native = Boolean(document.defaultView?.customElements.get("ha-alert"));
    const node = el(native ? "ha-alert" : "div", message, kind === "error" ? "notice error" : "notice");
    if (native) node.setAttribute("alert-type", kind === "error" ? "error" : "info");
    node.setAttribute("role", kind === "error" ? "alert" : "status");
    node.setAttribute("aria-live", kind === "error" ? "assertive" : "polite");
    if (kind === "loading") node.setAttribute("aria-busy", "true");
    return node;
  }

  // src/cards.js
  var cards = {
    "modes-plus-chip": ["Mode chip", "Toggle a mode or display its state and countdown."],
    "modes-plus-selector": ["Mode selector", "Switch between modes in an exclusive group."],
    "modes-plus-detail": ["Mode details", "Show control source, schedule, overrides and effects."],
    "modes-plus-active": ["Active modes", "See which modes are on right now."],
    "modes-plus-upcoming": ["Upcoming changes", "See known activations and deactivations in order."],
    "modes-plus-history": ["Mode history", "Track mode switches using Home Assistant history."]
  };
  function modeSwitches(hass) {
    return Object.values(hass.states).filter((state) => state.entity_id?.startsWith("switch.") && state.attributes.mode_id);
  }
  function countdown(date) {
    const min = Math.max(0, Math.ceil((Date.parse(date) - Date.now()) / 6e4));
    return [min >= 1440 && Math.floor(min / 1440) + "d", min >= 60 && Math.floor(min / 60) % 24 + "h", min % 60 + "m"].filter(Boolean).join(" ");
  }
  var ModeCardEditor = class extends HTMLElement {
    setConfig(config) {
      this.config = config;
      this.draw();
    }
    set hass(hass) {
      this._hass = hass;
      if (this.form) this.form.hass = hass;
      else this.draw();
    }
    draw() {
      if (!this.config || !this._hass) return;
      const kind = this.config.type?.replace("custom:", "");
      const switches = modeSwitches(this._hass);
      const schema = [{ name: "title", selector: { text: {} } }];
      const legacy = kind === "modes-plus-card";
      if (legacy) {
        schema.push({ name: "modes", selector: { select: { multiple: true, options: switches.map((s) => ({ value: s.attributes.mode_id, label: s.attributes.friendly_name || s.entity_id })) } } });
        schema.push({ name: "chips_only", selector: { boolean: {} } });
      } else {
        schema.push({ name: "entities", selector: { entity: { multiple: true, include_entities: switches.map((s) => s.entity_id), domain: "switch" } } });
      }
      if (kind === "modes-plus-history") schema.push({ name: "hours_to_show", selector: { number: { min: 1, max: 744, mode: "box" } } });
      if (legacy || ["modes-plus-chip", "modes-plus-active", "modes-plus-selector"].includes(kind)) schema.push({ name: "read_only", selector: { boolean: {} } });
      if (["modes-plus-chip", "modes-plus-active"].includes(kind)) schema.push({ name: "countdown", selector: { boolean: {} } });
      const form = this.form ||= el("ha-form");
      form.hass = this._hass;
      form.schema = schema;
      form.data = this.config;
      form.computeLabel = (field) => ({ entities: "Mode switches (empty shows all)", modes: "Modes", title: "Title", hours_to_show: "Hours to show", read_only: "Display only", chips_only: "Chips only", countdown: "Show countdown" })[field.name];
      if (!form.parentNode) {
        form.addEventListener("value-changed", (e) => {
          this.config = { ...this.config, ...e.detail.value };
          this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: this.config }, bubbles: true, composed: true }));
        });
        this.replaceChildren(form);
      }
    }
  };

  // src/translations/en.json
  var en_default2 = {
    manage: "Configure modes and devices",
    history: "State and history",
    manual: "Manual \xB7 resume to follow calendar",
    automatic: "Automatic",
    next_toggle: "Return to automatic",
    next_on: "Scheduled on",
    next_off: "Scheduled off",
    waiting_calendar: "Waiting for Jewish Calendar dates",
    activate: "Keep on",
    deactivate: "Keep off",
    override_until: "Override until (local time)",
    resume: "Resume automatic",
    until_cleared: "Until cleared",
    unable_to_load_modes: "Unable to load modes.",
    the_action_failed_try_again: "The action failed. Try again.",
    create_a_mode_in_devices_services_to_get_started: "Create a mode in Devices & services to get started.",
    group: "Group",
    mode: "Mode",
    none_normal_behavior: "None \xB7 normal behavior",
    duration: "Duration",
    apply: "Apply",
    priority: "{value1} \xB7 priority {value2}",
    no_managed_settings_use_this_mode_as_an_automation_condition: "No managed settings. Use this mode as an automation condition.",
    normal_behavior: "Normal behavior",
    started: "Started {value1} \xB7 {value2}",
    ends: "Ends {value1}",
    effective_overridden: "{value1} effective \xB7 {value2} overridden",
    no_modes_yet_choose_this_group_when_adding_a_mode_in_devices_services: "No modes yet. Choose this group when adding a mode in Devices & services.",
    create_group: "Create group",
    group_name: "Group name",
    refresh_modes: "Refresh modes",
    add_mode: "Add mode",
    integration_settings: "Integration settings",
    home_modes: "Home modes",
    "common.retry": "Retry",
    loading_modes: "Loading modes\u2026",
    choose_a_household_setting: "Choose a household setting",
    each_group_has_one_selected_mode_different_groups_can_stay_active_together_higher_pri: "Each group has one selected mode. Different groups can stay active together; higher priorities override conflicting settings. Choose None to clear a group.",
    your_groups: "Groups",
    some_device_actions_need_attention: "Some device actions need attention.",
    view_details: "View details",
    retry_device_actions: "Retry device actions",
    effective_settings: "Effective settings",
    no_settings_are_currently_controlled_by_modes: "No settings are currently controlled by modes.",
    recent_changes: "Recent changes",
    add_or_configure_modes_in_devices_services: "Add or configure modes in Devices & services",
    groups_household_settings_and_temporary_overrides: "Groups, household settings, and temporary overrides",
    changes_applied: "Changes applied",
    "30_minutes": "30 minutes",
    "1_hour": "1 hour",
    "2_hours": "2 hours",
    "8_hours": "8 hours",
    brightness: " \xB7 brightness {value}%",
    overridden_by: " \xB7 overridden by {name}",
    active: "active",
    inactive: "inactive"
  };

  // src/modes-plus.js
  var t = (key, values) => localize(haContext(), en_default2, key, values);
  var DOMAIN = "modes_plus";
  var LOGO_PATH = "M486.311003,109.999628L486.311003,401.999167C486.311003,448.360304 448.671798,485.999328 402.310872,485.999328L110.310822,485.999328C63.949897,485.999328 26.310691,448.360304 26.310691,401.999167L26.310691,385.540691L257.810744,385.540691C329.306921,385.540691 387.352601,327.495493 387.352601,255.999398C387.352601,184.503302 329.306921,126.458104 257.810744,126.458104L26.310691,126.458104L26.310691,109.999628C26.310691,63.638491 63.949897,25.999467 110.310822,25.999467L402.310872,25.999467C448.671798,25.999467 486.311003,63.638491 486.311003,109.999628ZM360.269124,255.999398C360.269124,312.547517 314.359153,358.457719 257.810744,358.457719L26.310691,358.457719L26.310691,153.541076L257.810744,153.541076C314.359153,153.541076 360.269124,199.451278 360.269124,255.999398ZM164.561139,255.999398C164.561139,306.637712 205.672754,347.749342 256.310847,347.749342C306.948940,347.749342 348.060555,306.637712 348.060555,255.999398C348.060555,205.361083 306.948940,164.249453 256.310847,164.249453C205.672754,164.249453 164.561139,205.361083 164.561139,255.999398ZM270.409264,185.999715C270.409264,205.506160 273.438428,214.011755 286.672051,227.245167C293.807392,234.380545 299.716417,238.371353 305.659787,240.487868C310.869839,242.343239 316.692103,243.038403 326.311007,243.038403C345.108664,243.038403 345.108664,268.960973 326.311007,268.960973C316.670671,268.960973 310.856091,269.653718 305.654329,271.506293C299.720746,273.619503 293.817117,277.609258 286.671829,284.754431C273.452860,297.972850 270.409264,306.519798 270.409264,325.999661C270.409264,343.281375 242.212779,343.281375 242.212779,325.999661C242.212779,306.493216 239.183615,297.987621 225.949991,284.754209C218.814650,277.618831 212.905626,273.628024 206.962255,271.511508C201.752204,269.656137 195.929940,268.960973 186.311036,268.960973C167.513379,268.960973 167.513379,243.038403 186.311036,243.038403C195.951372,243.038403 201.765952,242.345658 206.967713,240.493083C212.901296,238.379873 218.804926,234.390118 225.950214,227.244945C239.169183,214.026526 242.212779,205.479578 242.212779,185.999715C242.212779,168.718001 270.409264,168.718001 270.409264,185.999715Z";
  window.customIcons = window.customIcons || {};
  window.customIcons["modes-plus"] = {
    getIcon: async (name) => name === "logo" ? { path: LOGO_PATH, viewBox: "0 0 513 512" } : void 0
  };
  var DURATIONS = [[0, "until_cleared"], [30, "30_minutes"], [60, "1_hour"], [120, "2_hours"], [480, "8_hours"]];
  var sectionStyles = `
  hr { border: 0; border-block-start: 1px solid var(--divider-color, #e0e0e0); margin-block: 20px; }
  button.chip { cursor: pointer; font: inherit; min-height: 44px; }
  .chip.active { background: var(--primary-color); color: var(--text-primary-color, white); }
  .chip.active::after { content: "\u2713"; }
  input[type=datetime-local] { display:block; color: inherit; background:var(--card-background-color); padding:8px; border:1px solid var(--divider-color); border-radius:8px; font:inherit; }
  .event,.segments { display:flex; align-items:center; gap:10px; padding-block:10px; }
  .event div { flex:1; overflow-wrap:anywhere; }
  .event + .event,.mode-page + .mode-page { border-top:1px solid var(--divider-color); }
  .segments { flex-wrap:wrap; background:var(--secondary-background-color); padding:4px; border-radius:20px; gap:4px; }
  .segments button { background:transparent; color:var(--primary-text-color); border:none; border-radius:18px; flex:1; min-height:44px; font:inherit; cursor:pointer; }
  .segments button[aria-pressed=true] { background:var(--primary-color); color:var(--text-primary-color,white); font-weight:600; }
  .mode-page section { margin-block:16px; }
  .mode-page p { margin-block:8px; }
  .mode-page details { padding-block:8px; }
  [data-deadline] { font-variant-numeric:tabular-nums; white-space:nowrap; }
  .grid { display: block; }
`;
  var panelStyles = appStyles + collectionLayoutStyles + sectionStyles + `
  .ha-plus-collection-content .ha-plus-form-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .ha-plus-collection-content .ha-plus-form-grid .primary {
    grid-column: 1 / -1;
  }
  .ha-plus-collection-content .ha-plus-row h3 { min-width: 0; overflow-wrap: anywhere; }
  @container (max-width: 460px) {
    .ha-plus-collection-content .ha-plus-form-grid { grid-template-columns: minmax(0, 1fr); }
  }
`;
  var ModesView = class extends HTMLElement {
    _t(key, values) {
      return localize(this._hass, en_default2, key, values);
    }
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this._busy = false;
      this._generation = 0;
      this._selection = { group: "", mode: "", duration: 0 };
      this._outside = (event) => {
        for (const field of this.shadowRoot.querySelectorAll(".field")) {
          if (!event.composedPath().includes(field)) {
            const menu = field.querySelector(".listbox");
            if (menu) menu.hidden = true;
            field.querySelector(".combobox")?.setAttribute("aria-expanded", "false");
          }
        }
      };
    }
    set narrow(value) {
      this._narrow = value;
      const menu = this.shadowRoot.querySelector("ha-menu-button");
      if (menu) menu.narrow = value;
    }
    get narrow() {
      return this._narrow;
    }
    set hass(value) {
      const previous = this._hass;
      this._hass = value;
      if (this._graph) this._graph.hass = value;
      if (previous && previous.states !== value.states) {
        for (const node of this.shadowRoot.querySelectorAll("[data-deadline]")) node.textContent = countdown(node.dataset.deadline);
      }
      applyPreferences(this, value);
      const menu = this.shadowRoot.querySelector("ha-menu-button");
      if (menu) menu.hass = value;
      if (value.connection && !this._nativeLoading && !this._nativeReady) this._loadNative();
      if (!this.isConnected) return;
      const changed = !previous || Object.keys(value.states).some((key) => value.states[key].attributes.mode_id && value.states[key].attributes.mode_metric !== "remaining_time" && value.states[key] !== previous.states[key]) || Object.keys(previous.states).some((key) => previous.states[key].attributes.mode_id && !value.states[key]);
      if (changed || !this._data) this._refresh();
      else if (previous?.locale !== value.locale && !this._busy && !this.shadowRoot.activeElement) this._render();
    }
    async _loadNative() {
      this._nativeLoading = true;
      try {
        await loadNativeComponents(this);
        this._nativeReady = true;
        this._uiError = "";
      } catch (error) {
        this._uiError = error.message;
      } finally {
        this._nativeLoading = false;
        if (this.isConnected) this._render();
      }
    }
    set panel(value) {
      this._panel = value;
      const version = this.shadowRoot.querySelector("[data-version]");
      if (version) version.textContent = value?.config?.version ? `v${value.config.version}` : "";
    }
    connectedCallback() {
      this.ownerDocument.addEventListener("pointerdown", this._outside, true);
      if (this._hass) this._refresh();
    }
    disconnectedCallback() {
      this._generation++;
      this.ownerDocument.removeEventListener("pointerdown", this._outside, true);
    }
    async _refresh() {
      if (this._loading) {
        this._again = true;
        return;
      }
      this._loading = true;
      const generation = this._generation;
      if (!this._data) this._render();
      try {
        const data = await this._hass.callWS({ type: "modes_plus/snapshot" });
        if (generation === this._generation) {
          this._data = data;
          this._error = "";
        }
      } catch (error) {
        this._error = error.message || this._t("unable_to_load_modes");
      } finally {
        this._loading = false;
        if (this.isConnected) this._render();
        if (this._again && this.isConnected) {
          this._again = false;
          this._refresh();
        }
      }
    }
    async _perform(request) {
      this._busy = true;
      this._error = "";
      this._render();
      try {
        await request();
        showToast(this, this._t("changes_applied"));
      } catch (error) {
        this._error = error.message || this._t("the_action_failed_try_again");
      } finally {
        this._busy = false;
        const error = this._error;
        await this._refresh();
        if (error) {
          this._error = error;
          this._render();
        }
      }
    }
    _action(service, data) {
      return this._perform(() => this._hass.callService(DOMAIN, service, data));
    }
    _groups(modes) {
      const groups = new Map((this._data.groups || []).map((name) => [`group:${name}`, { key: `group:${name}`, name, group: name, members: [] }]));
      for (const mode of modes) {
        const key = mode.group ? `group:${mode.group}` : `mode:${mode.id}`;
        if (!groups.has(key)) groups.set(key, { key, name: mode.group || mode.name, group: mode.group || "", members: [] });
        groups.get(key).members.push(mode);
      }
      return [...groups.values()].filter((group) => !this._config?.modes?.length || group.members.some((mode) => this._config.modes.includes(mode.id))).sort((a, b) => a.name.localeCompare(b.name));
    }
    _choose(key, value) {
      this._selection[key] = value;
      if (key === "group") {
        this._selection.duration = 0;
        const group = this._currentGroups.find((item) => item.key === value);
        this._selection.mode = group?.members.find((mode) => mode.active)?.id || "";
      }
      this._render();
      if (key !== "group" || this.localName === "modes-plus-card") {
        focusControl(this.shadowRoot.querySelector(`[data-control="${key}"]`));
      }
    }
    _apply(group) {
      return this._action("select", {
        group: group.group,
        mode_id: this._selection.mode,
        duration: Number(this._selection.duration),
        ...!group.group ? { standalone_mode_id: group.members[0].id } : {}
      });
    }
    _controls(groups, compact) {
      if (!groups.length) return el("p", this._t("create_a_mode_in_devices_services_to_get_started"), "ha-plus-muted");
      let group = groups.find((item) => item.key === this._selection.group);
      if (!group) {
        group = groups[0];
        this._selection.group = group.key;
        this._selection.mode = group.members.find((mode) => mode.active)?.id || "";
      }
      if (!group.members.some((mode) => mode.id === this._selection.mode)) this._selection.mode = "";
      const form = el("div", void 0, "controls ha-plus-form-grid");
      if (compact) form.append(dropdown("group", this._t("group"), groups.map((item) => ({ value: item.key, label: item.name })), group.key, (value) => this._choose("group", value), this._busy, this._hass));
      form.append(
        dropdown("mode", this._t("mode"), [{ value: "", label: this._t("none_normal_behavior") }, ...group.members.map((mode) => ({ value: mode.id, label: mode.name }))], this._selection.mode, (value) => this._choose("mode", value), this._busy || !group.members.length, this._hass),
        dropdown("duration", this._t("duration"), DURATIONS.map(([value, label]) => ({ value, label: this._t(label) })), this._selection.duration, (value) => this._choose("duration", value), this._busy || !this._selection.mode, this._hass),
        button(this._t("apply"), () => this._apply(group), this._busy || !group.members.length, "primary")
      );
      return form;
    }
    _reason(mode, owner) {
      return mode.priority === owner.priority ? "equal priority, stable mode ID breaks tie" : "priority " + owner.priority + " over " + mode.priority;
    }
    _modeDetails(mode) {
      const detail = el("details");
      detail.append(el("summary", this._t("priority", { value1: mode.name, value2: mode.priority })));
      const entity = Object.keys(this._hass.states).find((key) => key.startsWith("switch.") && this._hass.states[key].attributes.mode_id === mode.id);
      if (entity) detail.append(button(this._t("history"), () => showMoreInfo(this, entity)));
      if (this._hass.user?.is_admin) detail.append(button(this._t("manage"), () => navigate(this, integrationUrl(DOMAIN))));
      for (const [key, effect] of Object.entries(mode.effects)) {
        const owner = this._data.modes.find((item) => item.id === this._data.effects[key]?.mode_id);
        const name = this._hass.states[key]?.attributes.friendly_name || key;
        const row = el("p");
        row.append(button(name, () => showMoreInfo(this, key), !this._hass.states[key], "ha-plus-text-button"), el("span", ` \xB7 ${effect.state}`));
        if (effect.brightness != null) row.append(el("span", this._t("brightness", { value: Math.round(effect.brightness / 255 * 100) })));
        if (mode.active && owner && owner.id !== mode.id) row.append(el("span", this._t("overridden_by", { name: owner.name }) + " (" + this._reason(mode, owner) + ")"));
        detail.append(row);
      }
      for (const [key, value] of Object.entries(mode.values)) {
        const winner = this._data.values[key];
        const owner = this._data.modes.find((m) => m.id === winner?.mode_id);
        const reason = mode.active && owner && owner.id !== mode.id ? " \xB7 " + owner.name + " supplies " + winner.value + " (" + this._reason(mode, owner) + ")" : "";
        detail.append(el("p", key + " = " + value + reason));
      }
      if (!Object.keys(mode.effects).length && !Object.keys(mode.values).length) detail.append(el("p", this._t("no_managed_settings_use_this_mode_as_an_automation_condition"), "ha-plus-muted"));
      return detail;
    }
    _modePage(mode) {
      const box = el("section", void 0, "mode-page");
      const states = Object.values(this._hass.states).filter((s) => s.attributes.mode_id === mode.id);
      const status = states.find((s) => s.attributes.mode_metric === "status");
      const header = el("div", void 0, "ha-plus-row");
      header.append(icon(mode.icon), el("h3", mode.name));
      const state = status?.state || (mode.active ? "active" : "inactive");
      box.append(header, el("p", [state.replaceAll("_", " "), mode.control_source, mode.group, "Priority " + mode.priority].filter(Boolean).join(" \xB7 "), "ha-plus-muted"));
      if (mode.active) box.append(el("p", "Active since " + formatDateTime(this._hass, mode.active.since)));
      const next = mode.active ? mode.next_deactivation : mode.next_activation;
      if (next) {
        const row = el("p", mode.active ? "Off in " : "On in ", "ha-plus-value");
        row.append(this._clock(next));
        box.append(row);
      }
      for (const [label, date] of [["Next activation", mode.next_activation], ["Next deactivation", mode.next_deactivation]]) {
        if (date) box.append(el("p", label + " \xB7 " + formatDateTime(this._hass, date)));
      }
      if (!next) box.append(el("p", "No confirmed change", "ha-plus-muted"));
      box.append(this._chips([mode]));
      if (mode.shabbat_schedule) box.append(this._schedule(mode));
      const blocker = mode.group && this._data.modes.find((other) => other.id !== mode.id && other.group === mode.group && other.active);
      if (blocker) box.append(el("p", blocker.name + " holds this group. Selecting " + mode.name + " replaces it."));
      box.append(el("h4", "Devices and values"));
      const details = this._modeDetails(mode);
      details.open = true;
      box.append(details);
      const history = el("details");
      history.append(el("summary", "History and sensors"));
      for (const s of states.filter((s2) => s2.attributes.mode_metric)) {
        const value = s.attributes.device_class === "timestamp" && Number.isFinite(Date.parse(s.state)) ? formatDateTime(this._hass, s.state) : s.state + (s.attributes.unit_of_measurement ? " " + s.attributes.unit_of_measurement : "");
        history.append(button(s.attributes.mode_metric.replaceAll("_", " ") + " \xB7 " + value, () => showMoreInfo(this, s.entity_id)));
      }
      for (const item of this._data.history.filter((i) => i.mode_id === mode.id).slice(0, 10)) {
        history.append(el("p", [item.active ? "On" : "Off", formatDateTime(this._hass, item.at), item.active && item.source, ...Object.entries(item.values || {}).map(([k, v]) => k + " = " + v)].filter(Boolean).join(" \xB7 ")));
      }
      box.append(history);
      return box;
    }
    _clock(date) {
      const span = el("span", countdown(date));
      span.dataset.deadline = date;
      return span;
    }
    _selector(group) {
      const section = el("section");
      section.append(el("h3", group.name));
      const row = el("div", void 0, "segments");
      row.setAttribute("role", "group");
      row.setAttribute("aria-label", group.name);
      const selected = group.members.find((m) => m.active)?.id || "";
      for (const mode of [{ id: "", name: "Off" }, ...group.members]) {
        const choice = el("button", mode.name);
        choice.type = "button";
        choice.disabled = this._busy || !!this._config.read_only;
        choice.setAttribute("aria-pressed", String(mode.id === selected));
        choice.addEventListener("click", () => {
          if (selected !== mode.id) this._action("select", { group: group.group, mode_id: mode.id, ...!group.group ? { standalone_mode_id: group.members[0].id } : {} });
        });
        row.append(choice);
      }
      section.append(row);
      return section;
    }
    async _historyGraph(container, entities) {
      try {
        const helpers = await window.loadCardHelpers();
        if (!container.isConnected) return;
        const graph = helpers.createCardElement({ type: "history-graph", hours_to_show: this._config.hours_to_show || 168, entities });
        graph.hass = this._hass;
        this._graph = graph;
        container.append(graph);
      } catch {
        const link = el("a", "Open Home Assistant history");
        link.href = "/history?entity_id=" + encodeURIComponent(entities.join(","));
        container.append(link);
      }
    }
    _dashboard(main, all) {
      const kind = this.localName;
      const switches = modeSwitches(this._hass);
      const selected = switches.filter((s) => !this._config.entities?.length || this._config.entities.includes(s.entity_id));
      const modes = all.filter((m) => selected.some((s) => s.attributes.mode_id === m.id));
      if (this._config.title) main.append(el("h2", this._config.title));
      if (!modes.length) {
        main.append(el("p", "No matching mode switches"));
        return;
      }
      if (kind === "modes-plus-selector") {
        for (const group of this._groups(all)) if (group.members.some((m) => modes.includes(m))) main.append(this._selector(group));
      } else if (kind === "modes-plus-detail") {
        for (const mode of modes) main.append(this._modePage(mode));
      } else if (kind === "modes-plus-upcoming") {
        const changes = [];
        for (const m of modes) {
          if (m.next_activation) changes.push([m.next_activation, m, "On"]);
          if (m.next_deactivation) changes.push([m.next_deactivation, m, "Off"]);
          if (m.control === "manual" && m.next_toggle) changes.push([m.next_toggle, m, "Resume calendar"]);
        }
        for (const [at, m, label] of changes.sort((a, b) => Date.parse(a[0]) - Date.parse(b[0]))) {
          const row = el("div", void 0, "event");
          const copy = el("div");
          copy.append(el("strong", m.name + " \xB7 " + label), el("div", formatDateTime(this._hass, at), "ha-plus-muted"));
          row.append(icon(m.icon), copy, this._clock(at));
          main.append(row);
        }
        if (!changes.length) main.append(el("p", "No upcoming changes"));
      } else if (kind === "modes-plus-history") {
        this._historyGraph(main, selected.map((s) => s.entity_id));
      } else {
        const visible = kind === "modes-plus-active" ? modes.filter((m) => m.active) : modes;
        main.append(visible.length ? this._chips(visible) : el("p", "No active modes", "ha-plus-muted"));
      }
    }
    _chips(modes) {
      const chips = el("div", void 0, "ha-plus-chips");
      for (const mode of modes) {
        const readOnly = this._config?.read_only;
        const chip = el(readOnly ? "span" : "button", void 0, `chip ha-plus-chip${mode.active ? " active" : ""}`);
        chip.append(icon(mode.icon || "mdi:home-switch"), el("span", mode.name));
        const next = mode.active ? mode.next_deactivation : mode.next_activation;
        if (this._config?.countdown && next) chip.append(this._clock(next));
        chip.setAttribute("aria-label", `${mode.name}: ${this._t(mode.active ? "active" : "inactive")}`);
        if (!readOnly) {
          chip.type = "button";
          chip.disabled = this._busy;
          chip.dataset.control = "chip-" + mode.id;
          chip.setAttribute("aria-pressed", String(Boolean(mode.active)));
          chip.addEventListener("click", () => this._action(mode.active ? "deactivate" : "activate", { mode_id: mode.id }));
        }
        chips.append(chip);
      }
      return chips;
    }
    _schedule(mode) {
      const box = el("section");
      const manual = mode.control === "manual";
      box.append(el("strong", mode.name + " \xB7 " + this._t(manual ? "manual" : "automatic")));
      for (const key of ["next_on", "next_off", ...manual ? ["next_toggle"] : []]) {
        if (mode[key]) box.append(el("p", this._t(key) + " \xB7 " + formatDateTime(this._hass, mode[key]), "ha-plus-muted"));
      }
      if (!mode.next_off) box.append(el("p", this._t("waiting_calendar")));
      if (manual) box.append(button(this._t("resume"), () => this._action("resume", { mode_id: mode.id }), this._busy, "primary"));
      const until = el("input");
      until.type = "datetime-local";
      until.required = true;
      const label = el("label", this._t("override_until"));
      label.append(until);
      box.append(label);
      for (const service of ["activate", "deactivate"]) {
        box.append(button(this._t(service), () => {
          until.min = new Date(Date.now() + 6e4 - (/* @__PURE__ */ new Date()).getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
          if (!until.reportValidity()) return;
          const duration = (new Date(until.value).getTime() - Date.now()) / 6e4;
          if (duration > 0) this._action(service, { mode_id: mode.id, duration });
        }, this._busy));
      }
      return box;
    }
    _groupCard(group) {
      const active = group.members.find((mode) => mode.active);
      const card = el("div", void 0, `group ha-plus-group${active ? " active" : ""}`);
      const row = el("div", void 0, "ha-plus-row");
      row.append(icon(active?.icon || "mdi:layers-outline"), el("h3", group.name));
      card.append(row, el("p", active?.name || this._t("normal_behavior"), "group-state ha-plus-value"));
      if (active) {
        card.append(el("p", this._t("started", { value1: formatDateTime(this._hass, active.active.since), value2: active.active.source }), "ha-plus-muted"));
        if (active.active.until) card.append(el("p", this._t("ends", { value1: formatDateTime(this._hass, active.active.until) }), "ha-plus-muted"));
        const owned = [...Object.values(this._data.effects), ...Object.values(this._data.values)].filter((item) => item.mode_id === active.id).length;
        const total = Object.keys(active.effects).length + Object.keys(active.values).length;
        card.append(el("p", this._t("effective_overridden", { value1: owned, value2: total - owned }), "ha-plus-muted"));
      }
      card.append(this._chips(group.members));
      for (const mode of group.members) {
        if (mode.shabbat_schedule) card.append(this._schedule(mode));
      }
      if (!group.members.length) card.append(el("p", this._t("no_modes_yet_choose_this_group_when_adding_a_mode_in_devices_services"), "ha-plus-muted"));
      for (const mode of group.members) {
        card.append(button(mode.name + " details", () => {
          this._detailId = mode.id;
          this._render();
        }));
      }
      return card;
    }
    _newGroup() {
      const detail = el("details", void 0, "create-group ha-plus-create");
      detail.open = Boolean(this._creatingGroup);
      detail.addEventListener("toggle", () => {
        this._creatingGroup = detail.open;
      });
      detail.append(el("summary", this._t("create_group")));
      const form = el("form");
      const { field, input } = textField(this._t("group_name"), {
        name: "group_name",
        required: true,
        maxLength: 80,
        disabled: this._busy
      });
      input.value = this._groupDraft || "";
      input.dataset.control = "new-group";
      input.addEventListener("input", () => {
        this._groupDraft = input.value;
      });
      const submit = el("button", this._t("create_group"));
      submit.type = "submit";
      submit.disabled = this._busy;
      form.append(field, submit);
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const name = input.value.trim();
        if (!name) return;
        this._perform(async () => {
          const result = await this._hass.callWS({ type: "modes_plus/create_group", name });
          this._groupDraft = "";
          this._selection.group = `group:${result.name}`;
          this._selection.mode = "";
          this._selection.duration = 0;
        });
      });
      detail.append(form);
      return detail;
    }
    _groupNavigation(groups, nav, mobile) {
      const selected = this._selection.group;
      const label = this._t("your_groups");
      nav.setAttribute("aria-label", label);
      const items = el("div", void 0, "ha-plus-collection-items");
      const picker = el("select");
      picker.id = "group-navigation";
      picker.dataset.control = "group";
      picker.disabled = this._busy;
      const pickerLabel = el("label", label);
      pickerLabel.setAttribute("for", picker.id);
      for (const group of groups) {
        const choice = el("button", void 0, "ha-plus-collection-item");
        choice.type = "button";
        choice.dataset.control = `group-${group.key}`;
        choice.disabled = this._busy;
        choice.setAttribute("aria-current", group.key === selected ? "page" : "false");
        choice.append(icon("mdi:layers-outline"), el("span", group.name, "ha-plus-collection-name"));
        choice.addEventListener("click", () => this._choose("group", group.key));
        items.append(choice);
        const option = el("option", group.name);
        option.value = group.key;
        option.selected = group.key === selected;
        picker.append(option);
      }
      picker.addEventListener("change", () => this._choose("group", picker.value));
      nav.replaceChildren(items);
      const canAdd = this._hass.user?.is_admin;
      mobile.hidden = !groups.length && !canAdd;
      if (groups.length) mobile.append(pickerLabel, picker);
      if (canAdd) {
        const addMode = () => collectionCreateButton(this._t("add_mode"), () => navigate(this, integrationUrl(DOMAIN, true)));
        const actions = el("div", void 0, "ha-plus-collection-create");
        actions.append(addMode());
        nav.append(actions);
        mobile.append(addMode());
      }
    }
    _render() {
      const focused = this.shadowRoot.activeElement?.dataset.control;
      const compact = this.localName !== "modes-plus-panel";
      this.shadowRoot.replaceChildren(el("style", compact ? appStyles + sectionStyles : panelStyles));
      const root = el("div", void 0, compact ? "ha-plus-compact" : "");
      if (!compact) {
        root.append(panelHeader("HA+ Modes", {
          hass: this._hass,
          narrow: this.narrow,
          domain: DOMAIN,
          iconUrl: "/modes_plus/icon.png",
          onRefresh: () => this._refresh(),
          refreshing: this._loading
        }));
      }
      const main = el("main", void 0, compact ? "ha-plus-compact-content" : "ha-plus-collection-content");
      const layout = el("div", void 0, compact ? "" : "ha-plus-collection-layout");
      const nav = el("nav", void 0, "ha-plus-collection-nav");
      const mobile = el("div", void 0, "ha-plus-collection-mobile");
      mobile.hidden = true;
      const body = el("div", void 0, compact ? "" : "ha-plus-collection-body");
      if (!compact) body.append(mobile);
      body.append(main);
      if (!compact) body.append(appFooter({
        githubUrl: "https://github.com/zvikarp/ha-plus-modes",
        documentationUrl: "https://github.com/zvikarp/ha-plus-modes#readme",
        version: this._panel?.config?.version
      }));
      if (!compact) layout.append(nav);
      layout.append(body);
      root.append(layout);
      if (this.localName === "modes-plus-card" && !this._config?.chips_only && !this._config?.read_only) main.append(el("h2", this._config?.title || this._t("home_modes")));
      if (this._uiError) {
        const error = notice(this._uiError, "error");
        error.append(button(this._t("common.retry"), () => this._loadNative()));
        main.append(error);
      }
      if (this._error) {
        const error = notice(this._error, "error");
        error.append(button(this._t("common.retry"), () => this._refresh()));
        main.append(error);
      }
      if (!this._data) {
        if (!this._error) main.append(notice(this._t("loading_modes"), "loading"));
        this.shadowRoot.append(root);
        return;
      }
      const modes = [...this._data.modes].sort((a, b) => b.priority - a.priority || a.name.localeCompare(b.name));
      const detail = modes.find((m) => m.id === this._detailId);
      if (cards[this.localName] || detail) {
        if (detail) {
          main.append(button("\u2039 All modes", () => {
            this._detailId = null;
            this._render();
          }), this._modePage(detail));
        } else this._dashboard(main, modes);
        this.shadowRoot.append(root);
        return;
      }
      if (compact && (this._config?.chips_only || this._config?.read_only)) {
        main.append(this._chips(modes.filter((mode) => !this._config.modes?.length || this._config.modes.includes(mode.id))));
        this.shadowRoot.append(root);
        return;
      }
      const groups = this._groups(modes);
      this._currentGroups = groups;
      const controls = el("section");
      if (!compact) controls.append(el("h2", this._t("choose_a_household_setting")));
      controls.append(this._controls(groups, compact));
      if (!compact) this._groupNavigation(groups, nav, mobile);
      if (!compact) {
        controls.append(el("p", this._t("each_group_has_one_selected_mode_different_groups_can_stay_active_together_higher_pri"), "ha-plus-muted"));
        if (this._hass.user?.is_admin) {
          controls.append(this._newGroup());
        }
      }
      main.append(controls);
      const grid = el("section", void 0, "grid ha-plus-card-grid");
      for (const group of groups) {
        if (compact || group.key === this._selection.group) {
          if (grid.childElementCount) grid.append(el("hr"));
          grid.append(this._groupCard(group));
        }
      }
      if (grid.childElementCount) main.append(el("hr"), grid);
      const errors = Object.entries(this._data.errors);
      if (errors.length) {
        const box = el("div", void 0, "notice error");
        box.setAttribute("role", "alert");
        box.append(el("p", this._t("some_device_actions_need_attention")));
        if (!compact) for (const [key, error] of errors) box.append(el("p", `${key}: ${error}`));
        const link = el("a", this._t("view_details"));
        link.href = "/ha-plus-modes";
        box.append(link, button(this._t("retry_device_actions"), () => this._action("retry", {}), this._busy));
        main.append(el("hr"), box);
      }
      if (!compact) {
        const explain = el("section");
        explain.append(el("h2", this._t("effective_settings")));
        for (const [key, item] of Object.entries(this._data.effects)) {
          const owner = this._data.modes.find((mode) => mode.id === item.mode_id);
          explain.append(el("div", `${this._hass.states[key]?.attributes.friendly_name || key} \u2192 ${item.desired.state}${item.desired.brightness ? ` \xB7 ${Math.round(item.desired.brightness / 255 * 100)}%` : ""} \xB7 ${owner?.group ? owner.group + " / " : ""}${owner?.name || item.mode_id}`, "ha-plus-detail-row"));
        }
        for (const [key, item] of Object.entries(this._data.values)) {
          const owner = this._data.modes.find((mode) => mode.id === item.mode_id);
          explain.append(el("div", `${key} \u2192 ${item.value} \xB7 ${owner?.group ? owner.group + " / " : ""}${owner?.name}`, "ha-plus-detail-row"));
        }
        if (!Object.keys(this._data.effects).length && !Object.keys(this._data.values).length) explain.append(el("p", this._t("no_settings_are_currently_controlled_by_modes"), "ha-plus-muted"));
        main.append(el("hr"), explain);
        const history = el("details");
        history.append(el("summary", this._t("recent_changes")));
        for (const item of this._data.history) history.append(el("p", `${item.mode} ${item.active ? "on" : "off"} \xB7 ${[...Object.entries(item.values || {}).map(([k, v]) => k + "=" + v), formatDateTime(this._hass, item.at)].join(" \xB7 ")}`, "ha-plus-muted"));
        main.append(el("hr"), history);
        if (this._hass.user?.is_admin) {
          const link = el("a", this._t("add_or_configure_modes_in_devices_services"));
          link.href = "/config/integrations/integration/modes_plus";
          main.append(el("hr"), link);
        }
      }
      this.shadowRoot.append(root);
      if (focused) focusControl([...this.shadowRoot.querySelectorAll("[data-control]")].find((control) => control.dataset.control === focused));
    }
  };
  var ModesPlusPanel = class extends ModesView {
  };
  var ModesPlusCard = class extends ModesView {
    setConfig(config) {
      if (config.modes !== void 0 && (!Array.isArray(config.modes) || config.modes.some((value) => typeof value !== "string"))) throw new Error("modes must be a list of mode IDs");
      if (config.entities !== void 0 && (!Array.isArray(config.entities) || config.entities.some((v) => typeof v !== "string" || !v.startsWith("switch.")))) throw new Error("Select mode switches");
      this._detailId = null;
      this._config = config;
      if (this._hass) this._render();
    }
    getCardSize() {
      return ["modes-plus-chip", "modes-plus-active"].includes(this.localName) ? 2 : 5;
    }
    static getConfigElement() {
      return document.createElement("modes-plus-editor");
    }
    static getStubConfig() {
      return { chips_only: true };
    }
  };
  if (!customElements.get("modes-plus-panel")) customElements.define("modes-plus-panel", ModesPlusPanel);
  if (!customElements.get("modes-plus-card")) customElements.define("modes-plus-card", ModesPlusCard);
  window.customCards = window.customCards || [];
  if (!window.customCards.some((card) => card.type === "modes-plus-card")) window.customCards.push({ type: "modes-plus-card", name: "HA+ Modes", description: t("groups_household_settings_and_temporary_overrides"), preview: true });
  if (!customElements.get("modes-plus-editor")) customElements.define("modes-plus-editor", ModeCardEditor);
  for (const [type, [name, description]] of Object.entries(cards)) {
    if (!customElements.get(type)) customElements.define(type, class extends ModesPlusCard {
      static getStubConfig() {
        return { entities: [], countdown: true };
      }
    });
    if (!window.customCards.some((c) => c.type === type)) window.customCards.push({ type, name: "HA+ \xB7 " + name, description, preview: true });
  }
})();
