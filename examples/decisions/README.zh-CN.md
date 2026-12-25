# “最晚什么时候能退”就等于“现在退掉”吗？

[English](README.md)

把两条客服消息放在一起看。顾客明说了“先帮我留着”，模型仍然判成要取消预约。英文里也出现了同样的误判。实际接入客服系统时，要先让顾客确认，再更改预约。

在仓库根目录用 Node.js 22.18+ 或 24 运行。离线回放无需装包、联网或下载模型。

```sh
node examples/decisions/run.mjs --scenario support --lang zh
node examples/decisions/run.mjs
node examples/decisions/test.mjs
```

每条结果都会列出判断标准、合成样本、预期标签、实测标签和置信度。默认的 **REPLAY** 模式读取 [snapshot.json](snapshot.json)，可对照 [scenarios.mjs](scenarios.mjs) 中在实测前写好的预期逐条核对。省略场景或语言参数即可查看所有场景或两种语言。

| `--scenario` | 要判断的问题 | 英文符合预期 | 中文符合预期 |
| --- | --- | ---: | ---: |
| `support` | 现在要退预约，还是只问退订规则？ | 1/2 | 1/2 |
| `meeting` | 这项待办敲定了吗？有负责人和截止时间吗？ | 2/2 | 2/2 |
| `ticket` | 该分到故障 `bug`、功能请求 `feature` 还是使用咨询 `help`？ | 2/3 | 3/3 |
| `community` | 发帖人在招揽买家吗？ | 2/2 | 2/2 |
| `research` | 这是实测结果还是预测？ | 2/2 | 2/2 |
| `release` | 升级时必须改配置吗？ | 2/2 | 2/2 |
| `qa` | 材料能支撑回答中的每个说法吗？ | 2/2 | 1/2 |
| `education` | 老师只给提示 `hint`，还是直接给出答案 `solution`？ | 2/2 | 2/2 |

## 哪四条判错了

本次快照使用 SiftJev-4B Q4_K_M，权重可对照[校验清单](../../MODELS_SHA256.txt)。**34 条原创教学样本中有 30 条符合预期**。样本很少，不能据此推算实际业务准确率。四条错例均已保留。

| 样本 | 预期 → 实测 | 置信度 | 判断依据 |
| --- | --- | ---: | --- |
| `support.en.no` | no → yes | 0.0406 | 顾客明确说要保留名额。 |
| `support.zh.no` | no → yes | 0.3735 | 顾客还在调班，要求先留着预约。 |
| `ticket.en.bug` | bug → help | 0.3885 | 用户已经选了横向，打印结果却是纵向，属于功能故障。 |
| `qa.zh.no` | no → yes | 0.0001 | 从打印服务时间推不出还书规则。 |

二分类 `noul` 的肯定概率达到 0.5 就记为 `yes`，多选一 `choice` 直接用返回的类别。网关用归一化熵计算[置信度](../../packages/sift-serve/gateway/prompt-format.ts)，衡量各选项的概率有多集中。接近零代表各选项难分高下，不能把它当成答对的概率。脚本保留四位小数。

## 本机重跑和换自己的输入

**LIVE** 模式需要本机已经运行加载了目标模型的 [sift-serve](../../packages/sift-serve/README.md)。启动该网关时请设置 `GATEWAY_PORT=8088`。脚本只向 `http://127.0.0.1:8088/v1/decisions` 逐条发送请求，每条超时 30 秒，不会启动服务、下载权重或跟随重定向。

```sh
node examples/decisions/run.mjs --live --scenario support --lang zh
printf '%s\n' '请帮我取消周四的课。' | node examples/decisions/run.mjs --live --scenario support --lang zh --input -
node examples/decisions/run.mjs --live --scenario ticket --lang zh --input '能增加批量导出功能吗？'
```

自定义输入需要同时指定场景和语言，结果标为 `UNSCORED`，不计分。客户端不会回显或保存这段文本。请使用虚构或脱敏内容，并确认本机服务的日志设置。脚本不会根据结果执行任何业务操作。

运行 `node examples/decisions/run.mjs --live` 可以重新实测全部样本。只有加上 `--save` 且全部内置样本跑完，才会替换快照。快照每条只保存标签和置信度。发布前请核对变化，同步更新两种语言的表格。预期与实测不符会显示 `FAIL` 并继续运行。参数错误、服务异常或返回值无效时，命令以非零状态退出。离线测试会验证回放和客户端行为，包括错例是否如实显示。

[查看完整实验和失败案例](../README.zh-CN.md)。用下面的命令逐条回放原版和改写版，再检查两次判断不一致时的复核量。

```sh
node examples/decisions/compare.mjs --details
node examples/decisions/challenge.mjs --details
```

两个脚本加 `--live` 可以重新推理，加 `--live --save` 会在全量完成后替换对应的实测记录。原始示例的 `run.mjs` 另支持 `--live --scenario support --lang zh --criteria`，把场景换成 `ticket` 或 `qa` 也可以。

## 严格查证模式

[看改对的题](https://siftkit.hellokaton.me/?demo=qa&lang=zh&case=21#lab) · [看新增的错题](https://siftkit.hellokaton.me/?demo=qa&lang=zh&case=37#lab)

仓库周三盘点导致当天不发货，能断定顾客不能下单吗？原版认可了这条推断。严格模式要求模型对肯定判断有更强的把握，才把回答记为有依据。它也会错过一些合理推断，比如 1.2 公里加 850 米等于 2050 米。

```sh
node examples/decisions/calibrate.mjs --details
node examples/decisions/run.mjs --scenario qa --lang zh --strict-qa
node examples/decisions/run.mjs --live --scenario qa --lang zh --strict-qa --input '材料：周三暂停发货。问：周三能下单吗？答：不可以。'
```

前两条离线回放。最后一条需要本机网关。严格模式只多做一次数值比较，使用原模型的一次判断。模型选 yes 且网关置信度达到 0.20 时才保留 yes。低于门槛的 yes 转成 no，表示未通过查证。置信度按四位小数比较，衡量选项概率的集中程度，0.20 不能解释成答对概率为 20%。

先将前两轮中共 48 道查证题转为开发集。从 0、0.05、0.10、0.20、0.30、0.40、0.50 里选答对最多的门槛，同分取较小值。锁定 0.20 后，才在[第三批 48 道独立题](qa-final.json)上对照。每种语言各 12 个正例、12 个反例。另测反向提问，让模型找材料没提供的依据，再把答案转回原方向。

| 最终测试 | 原版答对 | 严格模式答对 | 反向提问答对 | 误报有依据，原版 → 严格 | 漏掉有依据，原版 → 严格 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 中文 | 21/24 | 22/24 | 21/24 | 2 → 0 | 1 → 2 |
| 英文 | 19/24 | 22/24 | 21/24 | 4 → 1 | 1 → 1 |
| 合计 | 40/48 | 44/48 | 42/48 | 6 → 1 | 2 → 3 |

[开发记录](calibration.json)和[最终记录](qa-results.json)按题目顺序保存原标签、置信度、反向提问换算后的标签。开发题先取 holdout 的查证题，再取 challenge 的查证题。给 `calibrate.mjs` 加 `--fit --live` 可重新测开发集，`--live` 用固定门槛重跑最终题和反向提问对照。只在有意更新最终记录时加 `--live --save`。每套完整对照会向本机网关发 96 次请求。题量小，预期由 AI 编写。换领域或模型后需要重新验证。

上面自定义输入的措辞比测试题短。实跑这条简写时，原版和严格模式都给出了错误的 yes，置信度 0.3404。完整版还写了盘点原因、客服时间和关闭入口，置信度仅 0.0474。门槛能筛掉部分错误，解决不了所有改写。
