// Reverse the question and the label polarity. Do not expose the expected answer.
export function missingEvidence(lang) {
  const zh = lang === "zh";
  return {
    type: "noul",
    instructions: zh
      ? "只看材料，回答是否有任何一处说错了，或者材料没有给出足够信息？逐项核对范围、条件、例外和数值。"
      : "Does the answer contain any error or claim that cannot be established from the passage alone? Check scope, conditions, exceptions and quantities.",
    criteria: zh ? {
      false: "没有。回答的每个细节都能从材料推出。",
      true: "有。至少一处矛盾、偷换条件或缺少证据。",
    } : {
      false: "No. The passage entails the entire answer.",
      true: "Yes. At least one detail contradicts the passage or needs an assumption.",
    },
  };
}

// confidence is normalized entropy concentration, not P(correct).
export const qaCut = 0.2;
export function strictQA(label, confidence, cut = qaCut) {
  return label === "yes" && confidence >= cut ? "yes" : "no";
}
