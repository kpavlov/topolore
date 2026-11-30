/** Which format a file is in, from its name and content. */

export type Format =
  | "hcl"
  | "terraform-config"
  | "terraform-json"
  | "topolore"
  | "snapshot"
  | "compose"
  | "kubernetes"
  | "cloudformation"
  | "aws-tags"
  | "terraform-graph"
  | "unknown";

const IGNORED = /(^|\/)(\.git|node_modules|\.terraform)\/|(^|\/)(\.terraform\.lock\.hcl|package-lock\.json)$/;

/** Whether a file found in a folder is worth reading. */
export const wanted = (path: string) => /\.(tf|tofu|hcl|json|jsonl|ya?ml|dot|gv)$/i.test(path) && !IGNORED.test(path);

const HCL_BLOCK = /^[ \t]*(resource|node|group|edge|module|provider|terraform|variable|locals|data|output)\b[^\n:]*\{/m;

export function detectFormat(path: string, text: string): Format {
  if (/\.(tf|tofu)\.json$/i.test(path)) return "terraform-config";
  if (/\.(tf|tofu|hcl)$/i.test(path)) return "hcl";
  if (/^\s*(strict\s+)?digraph\b/.test(text)) return "terraform-graph";
  if (/\.(dot|gv)$/i.test(path)) return "unknown";
  if (/^\s*[[{]/.test(text) || /\.json$/i.test(path)) {
    if (/^\s*\{\s*"@level"/.test(text))
      throw new Error("This is the log of `terraform plan -json`. Load the output of `terraform show -json <planfile>` instead.");
    const data = JSON.parse(text) as Record<string, unknown> | null;
    if (!data || typeof data !== "object") return "unknown";
    if (data.rawSources || (data.version && data.topology)) return "snapshot";
    if (data.format_version && ["values", "planned_values", "resource_changes", "prior_state", "terraform_version"].some((k) => k in data))
      return "terraform-json";
    if (["nodes", "groups", "edges"].some((k) => Array.isArray(data[k]))) return "topolore";
    if (Array.isArray(data.ResourceTagMappingList)) return "aws-tags";
    const resources = Object.values((data.Resources ?? {}) as object);
    if (data.AWSTemplateFormatVersion || resources.some((r) => String(r?.Type).startsWith("AWS::"))) return "cloudformation";
    if (data.apiVersion && data.kind) return "kubernetes";
    if (data.services && typeof data.services === "object") return "compose";
    if (["resource", "data", "module", "terraform"].some((k) => data[k] && typeof data[k] === "object")) return "terraform-config";
    return "unknown";
  }
  const yaml = /\.ya?ml$/i.test(path);
  // Before HCL: code inlined in a template can look like a block.
  if (/^AWSTemplateFormatVersion\s*:/m.test(text) || (/^Resources\s*:/m.test(text) && /\bType\s*:\s*["']?AWS::/.test(text))) return "cloudformation";
  if (!yaml && HCL_BLOCK.test(text)) return "hcl";
  if (/^services\s*:/m.test(text)) return "compose";
  if (/^apiVersion\s*:/m.test(text) && /^kind\s*:/m.test(text)) return "kubernetes";
  return yaml ? "unknown" : "hcl";
}
