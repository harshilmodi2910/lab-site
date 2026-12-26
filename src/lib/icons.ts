// One Lucide icon per kind of tool. Project files use the names on the left,
// so changing an icon here changes it everywhere.
export const TOOL_ICONS = {
  admin: "user-cog",
  ai: "brain-circuit",
  attack: "swords",
  cloud: "cloud",
  code: "code-xml",
  container: "container",
  directory: "folder-tree",
  document: "file-check",
  endpoint: "monitor-check",
  firewall: "brick-wall-shield",
  framework: "scale",
  honeypot: "flame",
  ids: "radar",
  key: "key-round",
  mail: "mail",
  malware: "bug",
  network: "network",
  packets: "activity",
  policy: "shield-check",
  rules: "list-checks",
  scanner: "scan-search",
  siem: "shield",
  storage: "database",
  target: "target",
  terminal: "terminal",
  vm: "server",
} as const;

export type ToolIcon = keyof typeof TOOL_ICONS;
export const TOOL_ICON_NAMES = Object.keys(TOOL_ICONS) as [ToolIcon, ...ToolIcon[]];
