# SiftKit 0.3.0 · 让 Agent 验证哪一步能留在本地

把 [SKILL.md](SKILL.md) 丢给能读项目的 Agent，说一句话。

> 读这个文件，帮我把项目里最值得省的一次判断改成本地初筛。用已有结果盲测，算清错判和能省的调用，先别上线。

Agent 可以自己找代码、数据和现成规则。单文件带标准库验收脚本。只有空目录时能运行自检，无法凭空知道你的业务标准。只有自动打标时可以回放，不能据此放行。真实判例和预测始终留在受控目录。远端 Agent 可能会收到工具输出，私有数据务必通过本地脚本处理，只向 Agent 返回汇总。

## 先试十秒

在本目录使用 Python 3.11+。下列命令不需要 GPU、不联网、不安装依赖。

```sh
python3 route.py demo
python3 .
python3 . examples/current.csv --fields request --try plan,region
python3 . examples/current.csv --history examples/history.csv --fields request --target response --try plan,region
```

第一条用合成的中英支付事件演示分流、漂移告警和停用。第二条显示两个相同工单为何需要不同处理。第三条模拟没有标签时能找到哪些记录值得看。最后一条在前后两批数据中验证加入套餐是否有用。

## 真实效果

[公开实测和复现](examples/RESULTS.md) · [数据来源](examples/SOURCES.md) · [终端输出](examples/terminal.txt) · [命令及风险说明](README.md)

在英文客服基准里，3,055 条请求中有 295 条可优先分流到 ATM 队列，289 条正确、6 条误分。另 30 条相关请求仍交给原流程。原来每条都调用模型且分流后不再调用，才有机会少调 9.66%。这是离线估计。

先把建议写到旁路。每个语种都要独立通过。风险太高、没有可用阈值、样本过少或只有旧系统决定，都保留复核。已启用的本地建议可用 `python3 route.py disable 运行目录` 一键关闭，再启用需新验收。工具本身不会更改你的线上服务或调用大模型。
