// How diagrams look, and the fingerprint that ties each saved SVG to its source.
// Changing anything here makes every SVG out of date: run `npm run diagrams`.
import { createHash } from "node:crypto";

export const MERMAID_CONFIG = {
  startOnLoad: false,
  theme: "base",
  look: "classic",
  htmlLabels: false, // plain SVG text, so labels stay crisp and searchable
  fontFamily: "Space Grotesk Variable, system-ui, sans-serif",
  flowchart: { curve: "basis", nodeSpacing: 28, rankSpacing: 40, padding: 12, htmlLabels: false },
  themeVariables: {
    darkMode: true,
    fontSize: "16px",
    background: "#0E141C",
    primaryColor: "#141C27",
    primaryTextColor: "#E6EDF5",
    primaryBorderColor: "#33445A",
    lineColor: "#5B6B80",
    textColor: "#E6EDF5",
    edgeLabelBackground: "#0E141C",
    clusterBkg: "#0B1017",
    clusterBorder: "#1F2A38",
    titleColor: "#8A98AB",
  },
} as const;

// Nodes marked :::key in a project file get the mint outline.
export const KEY_CLASS = "classDef key stroke:#5EF2C2,stroke-width:2px";

export function diagramHash(source: string): string {
  return createHash("sha256")
    .update(JSON.stringify(MERMAID_CONFIG) + KEY_CLASS + source.trim())
    .digest("hex")
    .slice(0, 16);
}
