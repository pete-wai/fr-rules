// Run from a temporary copy beside the pinned upstream export-profile.ts.
import { isDeepStrictEqual } from "node:util";
import {
  getApplicableClasses,
  getRuleSubsets,
  resolveClassContent,
} from "./src/class-content";
import { loadRulesDocument } from "./src/rules";
import { visitRequirements } from "./src/traversal";

const [, , providerFile, revision] = Bun.argv;
const profile = await Bun.file(providerFile).json();
const providerRules = new Map<string, unknown>();
for (const process of Object.values(profile.FRR) as any[]) {
  for (const bucket of Object.values(process.data) as any[]) {
    for (const subset of Object.values(bucket) as any[]) {
      for (const [id, rule] of Object.entries(subset))
        providerRules.set(id, rule);
    }
  }
}

const document = loadRulesDocument();
const groups: Record<
  string,
  {
    info: { name: string };
    data: Record<string, Record<string, Record<string, unknown>>>;
  }
> = {};
visitRequirements(document, ({ id, requirement, location }) => {
  const [, process, , scope, subset] = location.split(".");
  if (scope !== "all" && scope !== "20x") return;
  const declarations = getRuleSubsets(document, location);
  if (!declarations.length) throw new Error("Missing subset at " + location);
  if (!declarations.some((d) => d.applicability.types.includes("20x"))) return;
  if (!getApplicableClasses(requirement, declarations).has("A")) return;
  const resolved = resolveClassContent(requirement, "a");
  let content = resolved;
  if (resolved.affects.includes("Providers")) {
    const exported = providerRules.get(id);
    if (!isDeepStrictEqual(exported, JSON.parse(JSON.stringify(resolved))))
      throw new Error("Provider export mismatch: " + id);
    content = exported as typeof resolved;
    providerRules.delete(id);
  }
  const group = (groups[process] ??= {
    info: { name: document.FRR[process].info.name },
    data: {},
  });
  const bucket = (group.data[scope] ??= {});
  (bucket[subset] ??= {})[id] = content;
});
if (providerRules.size)
  throw new Error(
    "Missing exported rules: " + [...providerRules.keys()].join(", "),
  );
console.log(
  JSON.stringify(
    {
      revision,
      version: profile.info.version,
      baseline: profile.info.meta.baseline,
      FRR: groups,
    },
    null,
    2,
  ),
);
