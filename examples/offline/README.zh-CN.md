# 本机跑通四个 HTML 处理场景

[English](README.md) · 简体中文

在仓库根目录用 Node 24 或 Node 22.18+ 运行。用 Node 22.6–22.17 时，在每条命令的 `node` 后加 `--experimental-strip-types`。示例直接在本机 CPU 上调用仓库里的 [siftdom](../../packages/siftdom)，不用安装依赖、启动网关、配置密钥或联网。运行时只向终端输出，不写文件。

```sh
node examples/offline/run.ts --list
node examples/offline/run.ts triage --lang zh --show-input
node examples/offline/run.ts
node examples/offline/test.ts
```

第二条命令会对比两个同名、同日期的页面。《旧车站的声音地图》有正文，进入阅读队列。换成只有站点链接的目录页，应用就会跳过。再把 `zh` 换成 `en` 试试。英文目录页被 `siftdom-0.1.0` 判成了文章，却没提取到正文，应用会给出 **`review`**，留给人复核。

## 只改一处，结果有什么不同？

每个场景默认跑中英文各一组。用 `--lang zh` 或 `--lang en` 只看一种语言。`siftdom` 这一行显示提取器返回的字段，`app` 这一行显示[应用规则](recipes.ts)给出的处理建议。命令只预览结果，不会真的入队或写库。

| 场景 | 样例 | 对照 |
| --- | --- | --- |
| `feed` | 从末班渡船的报道里取标题、日期（`2025-04-18`）和第一段正文，生成订阅卡片。 | 删掉日期标签，日期变成 `null`，文章判断也随之改变。卡片要求三个字段齐全，且页面被判为文章，所以这次暂缓生成（`hold`）。 |
| `markdown` | 把照片编号教程转成 Markdown，保留开头的元数据、小标题和 JS 代码块。 | 只留空容器和脚本标签。提取器不执行网页脚本，应用返回 `no-static-content`。 |
| `triage` | 旧车站的游记被判为文章，也有正文，进入阅读队列（`queue`）。 | 同名目录页只有链接。中文版两个条件都不满足，跳过（`skip`）。英文版两个判断有分歧，留待复核（`review`）。 |
| `chunks` | 按空行切分种子库说明，保留第 1、2 段，标出第 3 段重复。 | 只把第 3 段的归还时间从 16:00 改到 17:00，三段都会保留。去掉首尾空白后逐字比较，无法判断哪个时间才对。 |

已知是教程或资料页时，`markdown` 和 `chunks` 直接用提取到的内容，即使 `isArticle` 是 `false` 也会继续。两者都不检查正文是否完整。`feed` 处理的是订阅链接对应的 HTML，不抓取或解析 RSS。

## 换成本地网页

```sh
node examples/offline/run.ts feed --input examples/offline/saved.html
node examples/offline/run.ts markdown --input - --json < examples/offline/saved.html
```

把 [saved.html](saved.html) 的路径换成手头的 UTF-8 HTML 文件即可。指定一个场景，省略 `--lang`。`-` 表示从标准输入读取，`--json` 会输出报告数组。`--show-input` 会一并打印完整源码，含私人数据的结果请留在本机。输入为空、文件无法读取、场景名有误时，程序以状态码 1 退出。读到网页却没提取出正文，仍会返回报告。

[中英文对照样例](samples.ts)和本地示例页均为原创虚构内容，只用于演示，不能据此推算准确率。分享其他输入前请核对[数据规范](../../docs/DATA_POLICY.md)。
