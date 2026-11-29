// Copied next to the upstream exporter so these imports use the pinned checkout.
import { isDeepStrictEqual } from "node:util";
import {
  getApplicableClasses,
  getRuleSubsets,
  resolveClassContent,
} from "./src/class-content";
import { loadRulesDocument } from "./src/rules";
import { visitRequirements } from "./src/traversal";
import type { ContentClassKey, ClassName } from "./src/types";

const [, , directory, revision] = Bun.argv;
const document = loadRulesDocument();
type Rule = ReturnType<typeof resolveClassContent>;
type Variant = { profiles: string[]; rule: Rule };
const groups: Record<
  string,
  { name: string; rules: Record<string, Variant[]> }
> = {};
const profiles: string[] = [];
for (const [framework, classes] of Object.entries(
  document.info.meta!.profiles,
)) {
  const type = framework === "rev5" ? "Rev5" : "20x";
  for (const key of classes as ContentClassKey[]) {
    const className = key.toUpperCase() as ClassName;
    const profile = type + ":" + className;
    profiles.push(profile);
    const exported = await Bun.file(
      directory + "/" + framework + ":" + key + ".json",
    ).json();
    const providerRules = new Map<string, unknown>();
    for (const group of Object.values(exported.FRR) as any[]) {
      for (const bucket of Object.values(group.data) as any[]) {
        for (const subset of Object.values(bucket) as any[]) {
          for (const [id, rule] of Object.entries(subset))
            providerRules.set(id, rule);
        }
      }
    }
    visitRequirements(document, ({ id, requirement, location }) => {
      const [, process, , scope] = location.split(".");
      if (scope !== "all" && scope !== framework) return;
      const declarations = getRuleSubsets(document, location);
      if (!declarations.length)
        throw new Error("Missing subset at " + location);
      if (!declarations.some((d) => d.applicability.types.includes(type)))
        return;
      if (!getApplicableClasses(requirement, declarations).has(className))
        return;
      const rule = JSON.parse(
        JSON.stringify(resolveClassContent(requirement, key)),
      );
      if (rule.affects.includes("Providers")) {
        if (!isDeepStrictEqual(providerRules.get(id), rule))
          throw new Error("Provider export mismatch: " + profile + " " + id);
        providerRules.delete(id);
      }
      const group = (groups[process] ??= {
        name: document.FRR[process].info.name,
        rules: {},
      });
      const variants = (group.rules[id] ??= []);
      const existing = variants.find((v) => isDeepStrictEqual(v.rule, rule));
      if (existing) existing.profiles.push(profile);
      else variants.push({ profiles: [profile], rule });
    });
    if (providerRules.size)
      throw new Error("Missing exported rules: " + [...providerRules.keys()]);
  }
}
console.log(
  JSON.stringify(
    { revision, version: document.info.version, profiles, groups },
    null,
    2,
  ),
);
