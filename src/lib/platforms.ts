import type { Category } from "./catalog.ts";
import aws from "./platforms/aws.json" with { type: "json" };
import azure from "./platforms/azure.json" with { type: "json" };
import cloudflare from "./platforms/cloudflare.json" with { type: "json" };
import gcp from "./platforms/gcp.json" with { type: "json" };
import k8s from "./platforms/k8s.json" with { type: "json" };

/** How a platform styles its resources; one JSON file per platform in `platforms/`. */
export interface Platform {
  /** Resource colour per class; a class left out keeps the generic `--cat-*` tint. */
  colors: Partial<Record<Category, string>>;
  /** Group border colour, and by group kind (`vpc`, `region` …) where the platform has one. */
  group?: string;
  groups?: Record<string, string>;
  /** The platform's own class for a service, where its conventions differ from the generic name rules. */
  classes?: Record<string, Category>;
}

export const PLATFORMS = { aws, gcp, azure, k8s, kubernetes: k8s, cloudflare } as Record<string, Platform>;

export function groupColor(kind = ""): string | undefined {
  const [provider, ...rest] = kind.toLowerCase().split(".");
  const platform = PLATFORMS[provider];
  return platform?.groups?.[rest.join(".")] ?? platform?.group;
}
