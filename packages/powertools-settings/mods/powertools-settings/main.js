import { View, div } from "gpui-kit";
import { h_flex, v_flex, InputState, TextareaState } from "gpui-base";
import { appHome, checking, closeOverlay, pickFolder, props, readTextFile, settings, shared, setShared, theme, window, writeTextFile } from "herdr";
import * as apps from "./apps.js";
import { button, caption, card, heading, icon, input, row, segmented, toggle } from "./ui.js";
import { RULES, PRICES, SEEN, cleanRules, cleanPrices, ruleFor, priceFor, seen as seenList } from "./model-rules.js";
import { AGENTS, agentKey, agentOn, hasQuota } from "./usage-agents.js";

const FILE = "external-apps.json";
const EXTERNAL_EXTENSIONS = "file-explorer.externalExtensions";
const savedExtensions = () => {
  const extensions = shared(EXTERNAL_EXTENSIONS);
  return Array.isArray(extensions) ? extensions.join(", ") : "";
};
const DIR = "quick-actions.scriptDir", TIMEOUT = "quick-actions.timeoutMin";
const COLLECT_DEVCONTAINERS = "agent-usage.collectDevcontainers";
// Whether tabs-names labels its Editor, Files, Search and Git buttons: off unless true.
const TOOLBAR_LABELS = "tabs-names.toolbarLabels";
const DEFAULT_DIR = "~/.config/herdr-app/data/quick-actions/scripts";
const sections = { apps: ["External Apps", "layers"], quick: ["Quick Actions", "terminal"], usage: ["Agent Usage", "usage"], tabs: ["Tab Bar", "square"] };
const osNames = { macos: "macOS", linux: "Linux", windows: "Windows" };
const message = err => String(err?.message ?? err);
const effectiveTimeout = () => Number(shared(TIMEOUT)) > 0 ? Number(shared(TIMEOUT)) : 30;
// A price as text: USD per million tokens.
const usd = n => `$${Math.round(n * 1e4) / 1e4}`;
const priceText = p => `${usd(p.in)} input, ${p.cached === undefined ? "" : `${usd(p.cached)} cached, `}${usd(p.out)} output`;
const sameKey = (a, b) => a.toLowerCase() === b.toLowerCase();

export default class PowerToolsSettings extends View {
  init(_p, cx) {
    const p = props() ?? {};
    this.overlay = p.overlay;
    this.section = Object.hasOwn(sections, p.section) ? p.section : "apps";
    this.handle = cx.focus_handle();
    this.handle.focus();
    this.platform = window()?.platform ?? "macos";
    this.extensionsBase = savedExtensions();
    this.extensions = InputState.new({ value: this.extensionsBase, placeholder: ".pdf, .png, .jpg" });
    this.extensions.on("submit", (_e, cx) => this.saveExtensions(cx));
    this.timeout = InputState.new({ value: String(effectiveTimeout()) });
    this.timeoutBase = shared(TIMEOUT);
    this.timeout.on("submit", (_e, cx) => this.saveTimeout(cx));
    this.pattern = InputState.new({ value: "", placeholder: "qwen* or a model's name" });
    this.pattern.on("submit", (_e, cx) => this.addPattern("other", cx));
    // The price fields of the one row being priced (`pricing`: { row, key }, the row's id and the
    // name or pattern its price is saved under). A name two agents ran is two rows, so the row is
    // the agent and the name.
    this.price = { in: InputState.new({ value: "", placeholder: "Input" }), cached: InputState.new({ value: "", placeholder: "Cached" }), out: InputState.new({ value: "", placeholder: "Output" }) };
    for (const s of Object.values(this.price)) s.on("submit", (_e, cx) => this.savePrice(cx));
    this.doc = apps.readApps(null);
    if (!checking()) this.load(cx);
  }

  load(cx) {
    if (this.busy) return;
    this.busy = true;
    cx.spawn(async cx => {
      try {
        const text = await readTextFile(`${appHome()}/${FILE}`);
        this.doc = apps.readApps(text);
        this.expected = text;
        this.form = null;
        this.error = "";
        this.reset = false;
      } catch (e) { this.doc = null; this.error = message(e); }
      this.busy = false;
      cx.notify();
    });
  }

  save(cx, next) {
    if (this.busy || !this.doc) return;
    const doc = { ...next };
    if (!doc.disabledApps?.length) delete doc.disabledApps;
    const text = JSON.stringify(doc, null, 2) + "\n";
    try { apps.readApps(text); }
    catch (e) { this.error = message(e); cx.notify(); return; }
    this.busy = true;
    cx.spawn(async cx => {
      try {
        await writeTextFile(`${appHome()}/${FILE}`, text, this.expected);
        this.doc = doc;
        this.expected = text;
        this.form = null;
        this.reset = false;
        this.error = "";
      } catch (e) {
        this.error = `Could not save ${FILE}. ${message(e)}. Reload to read the current file.`;
      }
      this.busy = false;
      cx.notify();
    });
    cx.notify();
  }

  edit(entry, cx) {
    const spec = entry?.launch?.[this.platform];
    const field = (value, placeholder) => InputState.new({ value: value ?? "", placeholder });
    this.form = {
      original: entry, file: !entry || entry.targets.includes("file"), folder: !entry || entry.targets.includes("folder"),
      bundle: Boolean(spec?.bundle),
      id: field(entry?.id, "zed"), label: field(entry?.label, "Zed"),
      program: field(spec?.bundle ?? spec?.command, "Executable or bundle identifier"),
      extensions: field(entry?.extensions?.join(", "), ".md, .txt"),
      args: TextareaState.new({ value: (spec?.args ?? ["{path}"]).join("\n") }),
      at: TextareaState.new({ value: (spec?.at ?? []).join("\n") }),
    };
    this.reset = false;
    this.error = "";
    this.form.label.focus();
    cx.notify();
  }

  finish(cx) {
    const f = this.form;
    const values = {};
    for (const k of ["label", "id", "program", "args", "at", "extensions"]) values[k] = f[k].value();
    const entry = apps.launcher(f.original, this.platform, { ...values, bundle: f.bundle, file: f.file, folder: f.folder });
    this.save(cx, apps.saveLauncher(this.doc, f.original, entry));
  }

  formView(t) {
    const f = this.form;
    const field = (label, key, multi = false) => v_flex().gap(4).child(div().text_size(12).text_color(t.muted).child(label)).child(input(t, f[key], multi));
    const flag = (id, label) => h_flex().items_center().gap(6)
      .child(toggle(t, id, label, f[id], cx => { f[id] = !f[id]; cx.notify(); })).child(label);
    return v_flex().gap(10).text_size(13)
      .child(div().font_semibold().text_size(16).child(f.original ? "Edit launcher" : "Add a custom launcher"))
      .child(h_flex().gap(10).child(div().flex_1().min_w(0).child(field("Menu name", "label")))
        .child(div().flex_1().min_w(0).child(field("Unique ID", "id"))))
      .child(h_flex().gap(16).child(flag("file", "Files")).child(flag("folder", "Folders")))
      .child(field("File extensions (optional)", "extensions"))
      .when(this.platform === "macos", el => el.child(flag("bundle", "Use a macOS app bundle")))
      .child(field(f.bundle ? "Bundle identifier" : `Command on ${osNames[this.platform]}`, "program"))
      .when(!f.bundle, el => el.child(field("Arguments · one per line", "args", true))
        .child(field("Search match arguments · optional, one per line", "at", true))
        .child(div().text_size(12).text_color(t.dim).child("Use {path} and {repo} for paths, and {line} and {column} for search matches.")))
      .child(h_flex().gap(8)
        .child(button(t, "save-launcher", "Save launcher", this.busy ? null : cx => this.finish(cx), null, true))
        .child(button(t, "cancel-launcher", "Cancel", this.busy ? null : cx => { this.form = null; this.error = ""; cx.notify(); })));
  }

  appRow(t, entry, i, on) {
    const id = apps.appId(entry), label = apps.appLabel(entry);
    const action = fn => this.busy ? null : fn;
    const controls = h_flex().gap(3).items_center();
    if (on) {
      controls.child(button(t, id + "-up", "Move up", action(i > 0 && (cx => this.save(cx, apps.move(this.doc, i, -1)))), "up"))
        .child(button(t, id + "-down", "Move down", action(i < this.doc.apps.length - 1 && (cx => this.save(cx, apps.move(this.doc, i, 1)))), "down"));
    }
    if (typeof entry !== "string") controls.child(button(t, id + "-edit", "Edit launcher", action(cx => this.edit(entry, cx)), "square-pen"));
    controls.child(toggle(t, id + "-toggle", (on ? "Disable " : "Enable ") + label, on, cx => this.save(cx, apps.toggle(this.doc, entry, !on))));
    return row(t, label, typeof entry === "string" ? "Built-in preset" : entry.launch[this.platform]?.command ?? entry.launch[this.platform]?.bundle ?? "Configured for another platform", controls);
  }

  external(t) {
    if (this.form) return this.formView(t);
    if (!this.doc) return div().text_size(13).child(`Check ${FILE} and reload it to edit the menu.`);
    const act = fn => this.busy ? null : fn;
    const disabled = apps.inactive(this.doc);
    const enabled = this.doc.apps.map((entry, i) => this.appRow(t, entry, i, true));
    return v_flex().w_full().gap(26)
      .child(v_flex().w_full().child(heading(t, "Open in menus"))
        .child(card(t, enabled.length ? enabled : [row(t, "No apps", "The Open in menus show no apps.", div())]))
        .child(caption(t, "Choose which apps appear in the Open in menus in Files, Search and Spaces.")))
      .when(disabled.length > 0, el => el.child(v_flex().w_full().child(heading(t, "Available to enable"))
        .child(card(t, disabled.map((entry, i) => this.appRow(t, entry, i, false))))))
      .child(v_flex().w_full().gap(12)
        .child(h_flex().gap(8).flex_wrap()
          .child(button(t, "add-launcher", "Add launcher…", act(cx => this.edit(null, cx))))
          .child(button(t, "restore-defaults", "Restore defaults…", act(cx => { this.reset = true; cx.notify(); }))))
        .when(this.reset, el => el.child(card(t, [row(t, "Restore the three built-in apps?", "This removes custom launchers from this configuration.",
          h_flex().gap(5).child(button(t, "reset-confirm", "Restore", act(cx => this.save(cx, { ...this.doc, apps: [...apps.presetIds], disabledApps: [] }))))
            .child(button(t, "reset-cancel", "Cancel", act(cx => { this.reset = false; cx.notify(); }))))]))));
  }

  saveExtensions(cx) {
    const tokens = this.extensions.value().trim().split(/[,\s]+/).filter(Boolean);
    const current = savedExtensions();
    const validPart = part => /^[\p{L}\p{N}_+-][\p{L}\p{N}\p{M}_+-]*$/u.test(part);
    if (tokens.some(ext => !ext.replace(/^\./, "").split(".").every(validPart))) {
      this.extensionsError = "Enter file extensions such as .pdf or .png, separated by commas.";
    } else if (current !== this.extensionsBase) {
      this.extensionsBase = current;
      this.extensions.set_value(current);
      this.extensionsError = "The extensions changed elsewhere. The current list is shown.";
    } else {
      const extensions = [...new Set(tokens.map(ext => "." + ext.replace(/^\./, "").toLowerCase()))];
      setShared(EXTERNAL_EXTENSIONS, extensions);
      this.extensionsBase = extensions.join(", ");
      this.extensions.set_value(this.extensionsBase);
      this.extensionsError = "";
    }
    cx.notify();
  }

  fileDoubleClick(t) {
    return v_flex().w_full().child(heading(t, "File Explorer"))
      .child(card(t, [row(t, "Open in default app on double-click",
        "Enter the local file extensions to open externally. Single-click still previews them in File Editor.",
        h_flex().gap(6).items_center().child(div().w(155).child(input(t, this.extensions)))
          .child(button(t, "save-extensions", "Apply", cx => this.saveExtensions(cx))))]))
      .when(Boolean(this.extensionsError), el => el.child(caption(t, this.extensionsError, t.blocked)));
  }

  saveTimeout(cx) {
    const value = Number(this.timeout.value());
    if (!Number.isFinite(value) || value <= 0) this.quickError = "Enter a timeout greater than zero minutes.";
    else if (shared(TIMEOUT) !== this.timeoutBase) {
      this.timeoutBase = shared(TIMEOUT);
      this.timeout.set_value(String(effectiveTimeout()));
      this.quickError = "The timeout changed elsewhere. The current value is shown.";
    } else {
      setShared(TIMEOUT, value);
      this.timeoutBase = value;
      this.quickError = "";
    }
    cx.notify();
  }

  quick(t) {
    const dir = shared(DIR);
    return v_flex().w_full().child(card(t, [row(t, "Agent-written scripts", dir || DEFAULT_DIR,
      h_flex().gap(5).child(button(t, "pick-dir", "Choose folder…", cx => {
        cx.spawn(async cx => {
          try {
            const path = await pickFolder({ prompt: "Folder for agent-written scripts" });
            if (path) setShared(DIR, path);
            this.quickError = "";
          } catch (e) { this.quickError = message(e); }
          cx.notify();
        });
      })).when(Boolean(dir), el => el.child(button(t, "default-dir", "Reset", () => setShared(DIR, null))))),
      row(t, "Background job timeout", "Minutes before Quick Actions stops a new background job. Default is 30.",
        h_flex().gap(6).items_center().child(div().w(66).child(input(t, this.timeout)))
          .child(button(t, "save-timeout", "Apply", cx => this.saveTimeout(cx))))]))
      .when(Boolean(this.quickError), el => el.child(caption(t, this.quickError, t.blocked)));
  }

  // A model's or a pattern's rule: "other", "agent" (counted as its agent's), or null for none
  // (Agent Usage judges it). A key written in another case is replaced.
  setRule(key, as) {
    const rules = cleanRules(shared(RULES));
    for (const k of Object.keys(rules)) if (sameKey(k, key)) delete rules[k];
    if (as) rules[key] = as;
    setShared(RULES, Object.keys(rules).length ? rules : null);
  }

  // A model's or a pattern's price, { in, out, cached? } in USD per million tokens, or null for
  // none. A key written in another case is replaced.
  setPrice(key, price) {
    const prices = cleanPrices(shared(PRICES));
    for (const k of Object.keys(prices)) if (sameKey(k, key)) delete prices[k];
    if (price) prices[key] = price;
    setShared(PRICES, Object.keys(prices).length ? prices : null);
  }

  // What the pattern field holds, or null with what is wrong with it said in red.
  typed() {
    const key = this.pattern.value().trim();
    if (key && !/^\**$/.test(key)) { this.usageError = ""; return key; }
    this.usageError = "Enter a model's name or a pattern with * (qwen*).";
    return null;
  }

  addPattern(as, cx) {
    const key = this.typed();
    if (key) { this.setRule(key, as); this.pattern.set_value(""); }
    cx.notify();
  }

  // Price… beside the pattern field: what it holds becomes a row of Patterns with its price
  // fields open.
  pricePattern(prices, cx) {
    const key = this.typed();
    if (key) { this.pattern.set_value(""); this.startPrice(`pattern-${key.toLowerCase()}`, key, prices, cx); } else cx.notify();
  }

  // The price fields saved for the row being priced, or what is wrong with them, in red.
  savePrice(cx) {
    if (!this.pricing) return;
    const key = this.pricing.key;
    const read = s => { const v = s.value().trim().replace(/^\$/, "").replace(",", "."); return v === "" ? null : Number(v); };
    const ok = x => x !== null && Number.isFinite(x) && x >= 0;
    const price = { in: read(this.price.in), out: read(this.price.out) }, cached = read(this.price.cached);
    if (!ok(price.in) || !ok(price.out)) this.usageError = "Enter the input and the output price, in USD per million tokens.";
    else if (cached !== null && !ok(cached)) this.usageError = "Leave the cached price empty, or enter it in USD per million tokens.";
    else { this.setPrice(key, cached === null ? price : { ...price, cached }); this.pricing = null; this.usageError = ""; }
    cx.notify();
  }

  // A row turns into its price fields, filled with the price under its own name or pattern.
  startPrice(row, key, prices, cx) {
    const own = Object.entries(prices).find(([k]) => sameKey(k, key))?.[1];
    this.pricing = { row, key };
    this.price.in.set_value(own ? String(own.in) : "");
    this.price.cached.set_value(own?.cached === undefined ? "" : String(own.cached));
    this.price.out.set_value(own ? String(own.out) : "");
    this.usageError = "";
    this.price.in.focus();
    cx.notify();
  }

  usage(t) {
    const on = shared(COLLECT_DEVCONTAINERS) !== false;
    const rules = cleanRules(shared(RULES));
    const prices = cleanPrices(shared(PRICES));
    const models = seenList(shared(SEEN));
    const ownPrice = key => Object.entries(prices).find(([k]) => sameKey(k, key))?.[1];
    const pricing = row => this.pricing?.row === row;
    const stop = cx => { this.pricing = null; this.usageError = ""; cx.notify(); };
    // A row's control while it is being priced: the three fields, Save, Remove price when it has
    // one of its own, Cancel.
    const editor = (id, key) => h_flex().gap(6).items_center().flex_wrap()
      .children([this.price.in, this.price.cached, this.price.out].map(s => div().w(62).child(input(t, s))))
      .child(button(t, `${id}-price-save`, "Save", cx => this.savePrice(cx), null, true))
      .when(Boolean(ownPrice(key)), el => el.child(button(t, `${id}-price-remove`, "Remove price", cx => { this.setPrice(key, null); stop(cx); })))
      .child(button(t, `${id}-price-cancel`, "Cancel", stop));
    // A model the last collection saw: what Agent Usage judged it, the person's say, and its
    // price when it counts as other.
    const judged = models.map(m => {
      const own = Object.keys(rules).find(k => !k.includes("*") && sameKey(k, m.model));
      const rule = ruleFor(rules, m.model);
      return { ...m, own, rule, other: rule ? rule.as === "other" : m.auto, mine: m.agent === "codex" ? "Codex" : "Claude" };
    });
    const modelRow = m => {
      const how = m.rule && !m.own ? `${m.rule.as === "other" ? "Other" : m.mine} by ${m.rule.key}` : `Auto: ${m.auto ? "other" : `counted as ${m.mine}`}`;
      const price = priceFor(prices, m.model), own = ownPrice(m.model);
      const cost = m.other ? (price ? priceText(price) : "no price") : own ? `${priceText(own)}, not used while counted as ${m.mine}` : "";
      const detail = `${m.agent === "codex" ? "Codex" : "Claude Code"} · ${how}${cost ? ` · ${cost}` : ""}`;
      const id = `model-${m.agent}-${m.model}`;
      if (pricing(id)) return row(t, m.model, detail, editor(id, m.model));
      return row(t, m.model, detail, h_flex().gap(6).items_center()
        .when(m.other || Boolean(own), el => el.child(button(t, `${id}-price`, "Price…", cx => this.startPrice(id, m.model, prices, cx))))
        .child(segmented(t, id, [["auto", "Auto"], ["other", "Other"], ["agent", m.mine]], m.own ? rules[m.own] : "auto",
          (v, cx) => { this.setRule(m.model, v === "auto" ? null : v); cx.notify(); })));
    };
    // Shown: the models where something is in play (judged other, under a rule, with a price of
    // their own). The rest, an agent's own models, wait behind one row.
    const shown = this.allModels ? judged : judged.filter(m => m.auto || m.rule || ownPrice(m.model) || pricing(`model-${m.agent}-${m.model}`));
    const rest = judged.length - shown.length;
    const modelRows = shown.map(modelRow);
    if (!judged.length) modelRows.push(row(t, "No models yet", "Open Agent Usage: the models it finds are listed here.", div()));
    else if (rest || this.allModels) modelRows.push(row(t,
      this.allModels ? "All models are shown" : shown.length ? `${rest} more ${rest === 1 ? "model" : "models"}` : "No other models found",
      this.allModels ? "" : `${shown.length ? "Counted" : `${rest} ${rest === 1 ? "model" : "models"}, counted`} as Claude's or Codex's.`,
      button(t, "models-all", this.allModels ? "Show fewer" : "Show all", cx => { this.allModels = !this.allModels; cx.notify(); })));
    // Patterns: every rule and price no seen model has by its own name (a pattern, or a name not
    // seen yet), one row a key in any case, and what the field's Price… opened before it has a price.
    const listed = new Set(models.map(m => m.model.toLowerCase()));
    const entries = new Map();
    const entry = k => { const id = k.toLowerCase(); if (!entries.has(id)) entries.set(id, { key: k }); return entries.get(id); };
    const mine = k => k.includes("*") || !listed.has(k.toLowerCase());
    for (const [k, as] of Object.entries(rules)) if (mine(k)) entry(k).as = as;
    for (const [k, p] of Object.entries(prices)) if (mine(k)) entry(k).price = p;
    if (this.pricing?.row.startsWith("pattern-")) entry(this.pricing.key);
    const patternRow = e => {
      const id = `pattern-${e.key.toLowerCase()}`;
      const detail = `${e.as === "other" ? "Other" : e.as === "agent" ? "Counted as Claude or Codex" : "Auto"} · ${!e.price ? "no price" : `${priceText(e.price)}${e.as === "agent" ? ", not used" : ""}`}`;
      if (pricing(id)) return row(t, e.key, detail, editor(id, e.key));
      return row(t, e.key, detail, h_flex().gap(6).items_center().flex_wrap()
        .child(button(t, `${id}-price`, "Price…", cx => this.startPrice(id, e.key, prices, cx)))
        .child(segmented(t, id, [["auto", "Auto"], ["other", "Other"], ["agent", "Claude or Codex"]], e.as ?? "auto",
          (v, cx) => { this.setRule(e.key, v === "auto" ? null : v); cx.notify(); }))
        .child(button(t, `${id}-remove`, `Remove ${e.key}`, cx => { this.setRule(e.key, null); this.setPrice(e.key, null); cx.notify(); }, "x")));
    };
    // One switch an agent (usage-agents.js): off, Agent Usage doesn't read its files or its limit.
    const agentRows = AGENTS.map(a => {
      const live = agentOn(shared, a.id);
      const detail = hasQuota(a) ? `${a.files}. Its limit: ${a.limit}, by the ${a.window}.` : `${a.files}. Usage only, no limit.`;
      return row(t, a.long, detail,
        toggle(t, `agent-${a.id}`, live ? `Stop reading ${a.long}` : `Read ${a.long}`, live,
          () => setShared(agentKey(a.id), !agentOn(shared, a.id))));
    });
    return v_flex().w_full().gap(26)
      .child(v_flex().w_full().child(heading(t, "Agents"))
        .child(card(t, agentRows))
        .child(caption(t, "The widget and open Usage panel follow these switches immediately. Turning an agent off skips its files on every machine and keeps its history for when you turn it back on.")))
      .child(card(t, [row(t, "Collect devcontainer usage",
        "Use Docker to find Claude Code and Codex sessions on this computer and connected machines. Changes apply on the next Agent Usage refresh.",
        toggle(t, "collect-devcontainers", on ? "Turn off devcontainer usage collection" : "Turn on devcontainer usage collection", on,
          () => setShared(COLLECT_DEVCONTAINERS, shared(COLLECT_DEVCONTAINERS) === false)))]))
      .child(v_flex().w_full().child(heading(t, "Other models"))
        .child(caption(t, "These rules apply only to Claude Code and Codex. Models from Ollama, LM Studio, DeepSeek or a gateway can count as Other. Agent Usage shows their tokens outside the Claude and Codex limits, with dollars only at a price you give. Auto finds the models an agent has no price for. Choose Other for one served under a Claude or OpenAI name, and Claude or Codex for one of theirs served under another name. OpenCode, oh-my-pi, Hermes and Copilot models stay with their own agent. Copilot calls on your own key (BYOK) count as Other, with no price.").pt(0).pb(10))
        .child(card(t, modelRows)))
      .child(v_flex().w_full().child(heading(t, "Patterns"))
        .child(card(t, [
          ...[...entries.values()].map(patternRow),
          row(t, "Add a pattern", "A model's name, or a pattern with * for any characters. Give it a choice, a price or both.",
            h_flex().gap(6).items_center().flex_wrap().child(div().w(170).child(input(t, this.pattern)))
              .child(button(t, "pattern-other", "Other", cx => this.addPattern("other", cx)))
              .child(button(t, "pattern-agent", "Claude or Codex", cx => this.addPattern("agent", cx)))
              .child(button(t, "pattern-price", "Price…", cx => this.pricePattern(prices, cx)))),
        ]))
        .child(caption(t, "A model's own choice and price win over a pattern, and a longer pattern over a shorter one. Prices are in USD per million tokens, for models counted as Other. Without a cached price, cached input costs the input price. The dollars are estimates, marked ≈."))
        .when(Boolean(this.usageError), el => el.child(caption(t, this.usageError, t.blocked))));
  }

  // The tab bar's toolbar: names beside its buttons, or icons only (tabs-names reads the key on its next draw).
  tabBar(t) {
    const on = shared(TOOLBAR_LABELS) === true;
    return v_flex().w_full().child(card(t, [row(t, "Toolbar labels",
      "Names beside the Editor, Files, Search and Git buttons. Off, they are icons, each named in its tooltip. A window too narrow for the names shows the icons, and one too narrow for the icons hides the buttons.",
      toggle(t, "toolbar-labels", on ? "Show the toolbar as icons" : "Show the toolbar's labels", on, () => setShared(TOOLBAR_LABELS, !on)))]));
  }

  render() {
    const t = theme();
    // Herdr 0.1.19's Settings: as tall as 620 px or 85% of the window, and a
    // narrower navigation when the window is under 700 px.
    const viewport = globalThis.window?.viewport_size?.() ?? { width: 880 / 0.85, height: 620 / 0.85 };
    const zoom = settings()?.zoom || 1;
    const compact = viewport.width / zoom < 700;
    const nav = v_flex().min_h_full().p(10).gap(2)
      .child(div().px(10).pt(6).pb(12).text_size(16).font_semibold().text_color(t.foreground).child("Power Tools Settings"));
    for (const [id, [label, glyph]] of Object.entries(sections)) {
      const on = id === this.section;
      nav.child(h_flex().id("section-" + id).gap(10).px(10).py(7).items_center().rounded(7).cursor_pointer()
        .bg(on ? t.raised : "#00000000").hover(s => s.bg(t.hover))
        .on_click((_e, cx) => { this.section = id; this.handle.focus(); cx.notify(); })
        .child(icon(glyph, 15).text_color(on ? t.accent : t.dim))
        .child(div().flex_1().min_w(0).text_size(13.5).text_color(on ? t.foreground : t.muted).child(label)));
    }
    const body = v_flex().px(compact ? 14 : 28).py(compact ? 16 : 22).gap(18)
      .child(h_flex().items_center().child(div().flex_1().text_size(21).font_semibold().child(sections[this.section][0]))
        .child(button(t, "close-settings", "Close settings", () => closeOverlay(this.overlay), "x")));
    if (this.section === "quick") body.child(this.quick(t));
    else if (this.section === "usage") body.child(this.usage(t));
    else if (this.section === "tabs") body.child(this.tabBar(t));
    else {
      if (this.error) body.child(card(t, [row(t, "External apps could not be saved or loaded", this.error,
        button(t, "reload-apps", "Reload", cx => this.load(cx)))]));
      body.child(this.external(t));
      if (!this.form) body.child(this.fileDoubleClick(t));
    }
    return h_flex().id("powertools-settings").w_full().h(Math.max(1, Math.min(620, viewport.height * 0.85 / zoom - 2))).min_h(0)
      .bg(t.popover).text_color(t.foreground).track_focus(this.handle)
      .on_key_down((e, cx) => { if (e.key === "escape") { cx.stop_propagation(); closeOverlay(this.overlay); } })
      .child(div().id("nav").flex_none().w(compact ? 148 : 190).h_full().min_h(0).border_r(1).border_color(t.border)
        .overflow_y_scrollbar().child(nav))
      .child(div().id("body-" + this.section + (this.form ? "-form" : "")).flex_1().min_w(0).h_full().overflow_y_scrollbar().child(body));
  }
}
