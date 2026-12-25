// Keep the original labels. Describe the evidence each option requires.
const options = {
  support: {
    en: {
      false: "Keep the booking. The customer asks for information, is undecided or wants to keep it.",
      true: "Cancel now. The customer has decided to give up the booking and asks us to do so.",
    },
    zh: {
      false: "保留预约。顾客在咨询、还没决定或明确希望保留。",
      true: "立即取消。顾客已决定放弃这次预约，并要求我们办理。",
    },
  },
  qa: {
    en: {
      false: "Unsupported. At least one claim needs extra information or conflicts with the passage.",
      true: "Supported. Every claim follows from the text for the same subject, activity and conditions.",
    },
    zh: {
      false: "缺少依据。至少一个结论与材料矛盾，或需要补充材料才能判断。",
      true: "有依据。对象、事项和条件都对应，材料能推出回答的全部结论。",
    },
  },
  ticket: {
    en: {
      bug: "The user tried an existing feature and reports a wrong result, failure or regression.",
      feature: "The product lacks a capability and the user wants it added.",
      help: "The user asks how to use a working feature and reports no malfunction.",
    },
    zh: {
      bug: "用户操作了已有功能，结果与预期不符、运行失败或出现回退。",
      feature: "产品尚不支持，用户希望新增此能力。",
      help: "咨询如何使用正常工作的功能，没有报告故障。",
    },
  },
};
export function withCriteria(row) {
  const [task, lang] = row.id.split(".");
  const criteria = options[task]?.[lang];
  return criteria ? { ...row, question: { ...row.question, criteria } } : row;
}
