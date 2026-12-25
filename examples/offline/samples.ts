// Original, synthetic pages. Each pair changes one condition worth checking.
export const scenarios = {
  feed: "Feed preview from a saved article · 从文章生成订阅卡片",
  markdown: "Guide to Markdown · 把教程转成 Markdown",
  triage: "Reading queue · 筛掉目录页",
  chunks: "Knowledge base paragraphs · 知识库分段去重",
};
export type Scenario = keyof typeof scenarios;
export type Language = "en" | "zh";

export function sample(scenario: Scenario, lang: Language, counterexample: boolean): string {
  const zh = lang === "zh";
  const title = {
    feed: zh ? "末班渡船多等十分钟" : "The last ferry waits ten more minutes",
    markdown: zh ? "给展柜里的照片编号" : "Numbering photos in a display case",
    triage: zh ? "旧车站的声音地图" : "A sound map of the old station",
    chunks: zh ? "种子库的归还和借出时间" : "Returns and pickups at the seed library",
  }[scenario];

  function article(body: string) {
    return `<main><article><h1>${title}</h1>${body}</article></main>`;
  }

  function content() {
    switch (scenario) {
      case "feed":
        return article(zh ? `
          <p>从下周一起，北岸的末班渡船会多等十分钟。赶最后一班电车的乘客下车后，可以沿着河边慢慢走到码头。</p>
          <p>渡船原先开走的时候，电车刚好停在桥头。乘客常常能看到船尾的灯，却只能在岸边等夜间巴士。</p>
          <p>码头暂时保留旧时刻表，旁边会挂上手写的告示。白天往返两岸的船仍旧每半小时开一班。</p>` : `
          <p>Starting Monday, the last ferry from the north bank will wait ten extra minutes. That gives riders on the final tram time to walk to the pier.</p>
          <p>The boat used to pull away just as the tram stopped at the bridge. Riders could still see its lights while they waited for the night bus.</p>
          <p>The crew will pin a handwritten note beside the old timetable. Boats still cross the river every half hour during the day.</p>`);
      case "markdown":
        if (counterexample) return '<main id="app"></main><script src="/guide.js"></script>';
        return article(zh ? `
          <p>整理展柜时，先从左到右给每张照片一个序号。把序号写在照片背面的纸套上，换展时就能按原来的顺序放回去。</p>
          <h2>补齐两位数</h2>
          <p>把序号转成文字，在个位数前面补一个零。这样按文件名排序时，第十张照片就会排在第九张后面。</p>
          <pre><code class="language-js">const label = String(7).padStart(2, "0");</code></pre>
          <p>打印之前，把屏幕上的标签和纸套上的序号对一遍。如果几张照片共用一个纸套，就给它们加上不同的字母后缀。</p>` : `
          <p>Work from left to right and give each photo a number. Write it on the paper sleeve so you can put the photos back in order after a show.</p>
          <h2>Use two digits</h2>
          <p>Turn the number into a string and add a leading zero to single digits. Sorting the files by name will now put the tenth photo after the ninth.</p>
          <pre><code class="language-js">const label = String(7).padStart(2, "0");</code></pre>
          <p>Before printing, check each label against the number on its sleeve. If two prints share a sleeve, give each one a different letter suffix.</p>`);
      case "triage":
        if (counterexample) {
          const stops = zh ? ["站台", "钟楼", "隧道", "候车室"] : ["Platform", "Clock tower", "Tunnel", "Waiting room"];
          return `<main><h1>${title}</h1><ul>${stops.map((s, i) => `<li><a href="/${i}">${s}</a></li>`).join("")}</ul></main>`;
        }
        return article(zh ? `
          <p>我们原本想录下列车进站的声音。到了站台才发现，最先听到的动静来自头顶，风掀起了一小块松动的铁皮。</p>
          <p>在空荡荡的候车室里，一枚硬币掉在地上，回声穿过两排长椅。顺着这条回声走，能找到通往钟楼的小门。</p>
          <p>最后我们把录音按步行顺序排好。即使闭上眼睛，也能听出从候车室走到站台时，脚底的木板换成了石砖。</p>` : `
          <p>We came to record the arrival of the train. On the platform the first sound came from above, where a loose strip of tin lifted in the wind.</p>
          <p>In the empty waiting room, a coin fell to the floor. Its echo crossed two rows of benches and led us to a small door under the clock tower.</p>
          <p>We put the recordings in walking order. Even with your eyes closed you can hear where the wooden floor gives way to stone on the platform.</p>`);
      case "chunks": {
        const hours = (time: string) => zh
          ? `归还种子请在 ${time} 前到温室门口，把纸袋放进带盖的木箱，在袋子外面写上品种和采收月份。`
          : `Return seeds by ${time} at the greenhouse door. Leave each paper bag in the wooden box and write the variety and harvest month on the outside.`;
        const pickup = zh
          ? "借种子要到阅览室的柜台登记。每人可以选两包不同的种子，柜台旁边的卡片上写着每个品种适合的播种季节。"
          : "Pick up seeds at the reading room desk. Each visitor can choose two packets, and a card next to each variety lists its planting season.";
        return article(`<p>${hours("16:00")}</p><p>${pickup}</p><p>${hours(counterexample ? "17:00" : "16:00")}</p>`);
      }
    }
  }

  const date = scenario === "triage" || (scenario === "feed" && !counterexample)
    ? '<meta property="article:published_time" content="2025-04-18T09:30:00Z">'
    : "";
  return `<!doctype html><html lang="${lang}">
    <head><title>${title}</title>${date}</head><body>
    <nav><a href="/">${zh ? "返回首页" : "Back home"}</a></nav>
    ${content()}
    <footer>${zh ? "订阅周报" : "Get the newsletter"}</footer>
    </body></html>`;
}
