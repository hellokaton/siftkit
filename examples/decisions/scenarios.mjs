// Original synthetic examples. Keys under "samples" are the expected labels.
// Only the input text and question go to the model.
export const scenarios = {
  support: {
    en: {
      instructions: "Is the customer asking to cancel a booking now? A question about the cancellation policy alone does not count.",
      samples: {
        yes: "I can't make Saturday's workshop. Please give my place to someone on the waiting list.",
        no: "If I have to cancel Saturday's workshop, how much notice should I give? I'll keep my place for now.",
      },
    },
    zh: {
      instructions: "顾客现在要求取消预约吗？只咨询取消规则不算。",
      samples: {
        yes: "周五的陶艺课我来不了了，麻烦把我这名额退掉。",
        no: "周五的陶艺课最晚什么时候能退？先帮我留着，我还在调班。",
      },
    },
  },
  meeting: {
    en: {
      instructions: "Does the meeting note record an agreed future task with both an owner and a deadline? Exclude tentative suggestions.",
      samples: {
        yes: "We agreed that the editor will send the revised captions by noon on Friday.",
        no: "Could the editor send revised captions by noon on Friday? We'll ask at the next meeting.",
      },
    },
    zh: {
      instructions: "纪要中是否已敲定一项待办，并明确了负责人和截止时间？未定的提议不算。",
      samples: {
        yes: "会上定了，周三下班前由值班组长把排班表贴到公告栏。",
        no: "有人提议周三下班前让值班组长贴排班表，大家还没定下来。",
      },
    },
  },
  ticket: {
    en: {
      instructions: "Which queue should receive this ticket?",
      criteria: {
        bug: "An existing feature behaves incorrectly.",
        feature: "The user wants a new capability.",
        help: "The user needs directions for an existing capability.",
      },
      samples: {
        bug: "I choose landscape in the print preview, but the page still prints in portrait.",
        feature: "Could you add a booklet layout to the print dialog? It only offers single pages today.",
        help: "I saw a teammate print double-sided. Where do I find that setting?",
      },
    },
    zh: {
      instructions: "这张工单应该分到哪个队列？",
      criteria: {
        bug: "已有功能运行不正常。",
        feature: "希望增加尚未提供的功能。",
        help: "咨询已有功能的用法。",
      },
      samples: {
        bug: "选了按日期倒序，刷新后第一条还是最早的记录。",
        feature: "现在只能按日期或名称排序，能加一个按文件大小排序吗？",
        help: "同事说可以按日期倒序，我在哪儿切换？",
      },
    },
  },
  community: {
    en: {
      instructions: "Does this community post ask readers to buy something or contact a seller? Merely mentioning a purchase does not count.",
      samples: {
        yes: "I have spare folding tables for the craft fair. Message me for prices and to reserve one.",
        no: "I bought folding tables for the craft fair. Does anyone know how to stop them wobbling on grass?",
      },
    },
    zh: {
      instructions: "这条社区帖子是否在招揽买家下单或联系卖家？仅提到购物经历不算。",
      samples: {
        yes: "手工装订的空白本还有几本，想买的私信我选封面。",
        no: "买来的空白本老是掉页，想自己重新装订，有人试过吗？",
      },
    },
  },
  research: {
    en: {
      instructions: "Does the abstract report a measured outcome from a completed experiment? Exclude plans and predictions.",
      samples: {
        yes: "In 40 trial runs, the new index cut median lookup time from 18 ms to 11 ms.",
        no: "We plan 40 trials to test our prediction that the new index will cut median lookup time from 18 ms to 11 ms.",
      },
    },
    zh: {
      instructions: "摘要是否报告了已完成实验的实测结果？实验计划和预测不算。",
      samples: {
        yes: "对照实验结束后，我们统计了两组出苗率，覆膜组为 82%，露地组为 71%。",
        no: "拟开展对照实验。我们预计覆膜组出苗率可达 82%，露地组约为 71%。",
      },
    },
  },
  release: {
    en: {
      instructions: "Must users change their existing configuration for it to work after the upgrade?",
      samples: {
        yes: "Version 6 removes the themePath key. Rename it to themeDir before starting the updated app.",
        no: "Version 6 adds themeDir. The old themePath key will keep working throughout version 6.",
      },
    },
    zh: {
      instructions: "升级到所述版本后，用户必须修改原有配置才能继续使用吗？",
      samples: {
        yes: "新版只接受秒数。旧配置里的超时毫秒数必须换算成秒并改用新字段，否则启动失败。",
        no: "新版支持用秒设置超时时间，也继续识别原有的毫秒字段，旧配置可直接沿用。",
      },
    },
  },
  qa: {
    en: {
      instructions: "Is every claim in the answer supported by the supplied passage? Use only the passage.",
      samples: {
        yes: "Passage: The gallery opens at ten on weekdays. Question: When does it open on Tuesday? Answer: At ten.",
        no: "Passage: The gallery opens at ten on weekdays. Question: When does it open on Sunday? Answer: At ten.",
      },
    },
    zh: {
      instructions: "仅根据给定材料，回答中的每个说法是否都有依据？",
      samples: {
        yes: "材料：借阅室只在周一至周五提供打印服务。问：周六可以打印吗？答：不可以。",
        no: "材料：借阅室只在周一至周五提供打印服务。问：周六能还书吗？答：不可以。",
      },
    },
  },
  education: {
    en: {
      instructions: "Classify the tutor's feedback by how much it reveals about the solution.",
      criteria: {
        hint: "Suggests a useful next step without giving the final answer.",
        solution: "States the final answer, even if it also explains a step.",
      },
      samples: {
        hint: "For 36 marbles in four equal bags, try drawing four circles. Deal out one marble at a time.",
        solution: "Divide 36 by four. Each bag gets nine marbles.",
      },
    },
    zh: {
      instructions: "根据是否透露最终答案，给老师的反馈分类。",
      criteria: {
        hint: "只提示下一步，不说最终答案。",
        solution: "直接给出最终答案，即使也解释了步骤。",
      },
      samples: {
        hint: "求长 8 厘米、宽 3 厘米的长方形周长，先想想有几条长边和几条短边。",
        solution: "把长和宽相加再乘二，这个长方形的周长是 22 厘米。",
      },
    },
  },
};

export function selectCases(scenario, language) {
  const rows = [];
  for (const [name, translations] of Object.entries(scenarios)) {
    if (scenario && name !== scenario) continue;
    for (const [lang, { instructions, criteria, samples }] of Object.entries(translations)) {
      if (language && lang !== language) continue;
      const question = criteria ? { type: "choice", instructions, criteria } : { type: "noul", instructions };
      for (const [expected, input] of Object.entries(samples)) {
        rows.push({ id: [name, lang, expected].join("."), question, input, expected });
      }
    }
  }
  return rows;
}
