export const versions = ["2.4.2", "3.0.0", "3.3.2", "3.5.0"] as const;
type Version = (typeof versions)[number];

export function describeVersions(
  adminVersion: Version,
  executorVersion?: Version,
) {
  const modern = adminVersion === "3.3.2" || adminVersion === "3.5.0";
  const splitPython =
    executorVersion === "3.3.2" || executorVersion === "3.5.0";
  return {
    evidence: "source-only",
    adminVersion,
    login: modern ? "/auth/doLogin" : "/login",
    create: modern ? "/jobinfo/insert" : "/jobinfo/add",
    remove: modern ? "/jobinfo/delete" : "/jobinfo/remove",
    pagination: modern ? ["offset", "pagesize"] : ["start", "length"],
    executorVersion: executorVersion ?? null,
    pythonCommand: executorVersion
      ? splitPython
        ? "python3"
        : "python"
      : null,
    runtimeVerified: false,
  };
}
