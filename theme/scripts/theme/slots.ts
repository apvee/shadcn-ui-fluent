export function slots(names: string, scope = ".fluent") {
  return (
    scope + " :is(" +
    names
      .split(" ")
      .map((name) => `[data-slot="${name}"]`)
      .join(", ") +
    ")"
  );
}
