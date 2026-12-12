// The agents Agent Usage reads, in the order it shows them: the dialog, the widget and Power
// Tools Settings loop over this list. Kept the same in agent-usage and powertools-settings
// (docs/check-shared.py): a mod imports only from its own folder.
//
//   id       the collector's agent, its rows' `agent`, and its --no-<id> flag
//   name     its name in the dialog and the widget; long: in Settings
//   icon     its icon, from the app's home; tint: a one-color glyph (currentColor), drawn in the
//            text color, so it shows in light and dark themes
//   files    where the collector finds its sessions (on every machine, and in dev containers for
//            Claude and Codex), as `~/...`
//   limit    how its limit is read; window: "week" or "month". Usage-only agents omit both.
//   otherRules  whether Other models rules and prices apply to this agent
//   cost     what its side figure is: "usd" (its own cost), "estimate" (≈ dollars from a price
//            table) or "requests" (≈ what its plan counts: AI Credits, or premium requests)
//
// Each has a switch in Power Tools Settings, shared `agent-usage.<id>`, on unless false: off,
// the collector doesn't read its files and the widget stops reading its limit.

export const AGENTS = [
  { id: "claude", name: "Claude", long: "Claude Code", icon: "icons/claude.svg", files: "~/.claude/projects",
    limit: "the statusline's weekly reading", window: "week", cost: "usd", otherRules: true },
  { id: "codex", name: "Codex", long: "Codex", icon: "icons/codex.svg", files: "~/.codex/sessions",
    limit: "the rate limits in its session files", window: "week", cost: "estimate", otherRules: true },
  { id: "copilot", name: "Copilot", long: "GitHub Copilot CLI", icon: "icons/copilot.svg", tint: true, files: "~/.copilot/session-state",
    limit: "the quota in its user cache", window: "month", cost: "requests" },
  { id: "opencode", name: "OpenCode", long: "OpenCode", icon: "icons/opencode.svg", tint: true,
    files: "~/.local/share/opencode", cost: "usd" },
  { id: "omp", name: "oh-my-pi", long: "oh-my-pi", icon: "icons/omp.svg", tint: true,
    files: "~/.omp/stats.db", cost: "usd" },
  { id: "hermes", name: "Hermes", long: "Hermes", icon: "icons/hermes.svg", tint: true,
    files: "~/.hermes/state.db", cost: "usd" },
];

export const AGENT_IDS = AGENTS.map((a) => a.id);
export const agentOf = (id) => AGENTS.find((a) => a.id === id) ?? null;
const entry = (agent) => typeof agent === "string" ? agentOf(agent) : agent;
export const hasQuota = (agent) => {
  const a = entry(agent);
  return Boolean(a?.limit && a.window);
};
export const usesOtherRules = (agent) => entry(agent)?.otherRules === true;
export const QUOTA_AGENTS = AGENTS.filter(hasQuota);
export const QUOTA_AGENT_IDS = QUOTA_AGENTS.map((a) => a.id);
export const agentName = (id) => agentOf(id)?.name ?? id;
// The shared key of an agent's switch.
export const agentKey = (id) => `agent-usage.${id}`;
// shared: herdr's shared(). → whether the agent is on, and the agents that are on.
export const agentOn = (shared, id) => shared(agentKey(id)) !== false;
export const agentsOn = (shared) => AGENT_IDS.filter((id) => agentOn(shared, id));
export const quotaAgentsOn = (shared) => QUOTA_AGENT_IDS.filter((id) => agentOn(shared, id));
