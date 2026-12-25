import { z } from "zod";
import { describeVersions, versions } from "./profiles.js";

export const runtimeInput = {
  from: z.enum(versions).describe("Current executor tag"),
  to: z.enum(versions).describe("Target executor tag"),
};

function commands(tag: (typeof versions)[number]) {
  const python = describeVersions(tag, tag).pythonCommand;
  return {
    GLUE_PYTHON: python,
    GLUE_PYTHON2: python === "python3" ? "python" : null,
    GLUE_POWERSHELL: tag === "3.5.0" ? "pwsh" : "powershell",
  };
}

export function compareRuntimes({
  from,
  to,
}: {
  from: (typeof versions)[number];
  to: (typeof versions)[number];
}) {
  const before = commands(from);
  const after = commands(to);
  const changes = (Object.keys(before) as (keyof typeof before)[])
    .filter((key) => before[key] !== after[key])
    .map((mode) => ({ mode, before: before[mode], after: after[mode] }));
  return { from, to, changes, evidence: "source-only", runtimeVerified: false };
}
