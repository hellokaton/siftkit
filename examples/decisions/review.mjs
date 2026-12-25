// Two local calls per item. Neither vote can authorize a business action.
import { predict } from "./run.mjs";
import { withCriteria } from "./criteria.mjs";

export async function review(row, infer = predict) {
  const revision = withCriteria(row);
  if (revision === row) throw new Error("Expected support, qa or ticket");
  const first = await infer(row);
  const second = await infer(revision);
  const votes = [first.label, second.label];
  if (first.label !== second.label) return { route: "review", votes };
  return { route: "suggest", label: first.label, votes };
}
