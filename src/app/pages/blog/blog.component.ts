import { Component } from '@angular/core';

interface BlogPost {
  id: string;
  title: string;
  date: string;
  category: string;
  tags: string[];
  readingTime: number;
  excerpt: string;
  content: string;
}

@Component({
  selector: 'app-blog',
  templateUrl: './blog.component.html',
  styleUrls: ['./blog.component.scss'],
})
export class BlogComponent {
  readonly categories = ['全部', '前端工程', 'AI 应用', '数据可视化'];
  activeCategory = '全部';
  expandedId = 'post-scoring';

  // 静态博客内容，按日期倒序排列，最新的一篇默认展开
  readonly posts: BlogPost[] = [
    {
      id: 'post-scoring',
      title: '用五个维度给 Hacker News 打分：视频日报选题的排序设计',
      date: '2026-12-30',
      category: 'AI 应用',
      tags: ['AI 打分', 'Prompt 设计', 'HackerNews'],
      readingTime: 8,
      excerpt:
        '机器给出的「重要」往往和人想看的「有吸引力」不是一回事。这篇文章记录我们如何把一句笼统的排序需求，拆成五个可解释的维度，并让人工终选成为流水线的最后一环。',
      content: `
## 从「按热度排序」说起

Hacker News 每天有几百条新帖，按分数排序是最省事的做法，但热度衡量的是「有多少人点了赞」，而不是「这条新闻做成一期视频好不好看」。一条纯技术 RFC 可能分数很高，却完全没有画面感；一条冷门但离谱的产品发布，分数平平，却特别适合做开头。

所以我们把排序目标改成一句更具体的话：**这条新闻做成 5 分钟视频，观众会不会想看下去。**

## 五个维度，四个问题

打分不做成单一总分，而是拆成互相独立的五项，每项 0 到 10：

| 维度 | 回答的问题 |
| --- | --- |
| 冲击力 impact | 结论是否反直觉、有冲突？ |
| 新奇度 novelty | 是否是第一次出现的东西？ |
| 上手价值 handsOn | 观众能不能立刻自己试一下？ |
| 话题性 buzz | 是否会引发争论或转发？ |
| 故事性 story | 有没有主角、转折和结果？ |

另外单独加了一项「中国相关」，因为它不是吸引力维度，而是选题偏好：同一批新闻里，与国内开发者更贴近的更适合放进片单。

## Prompt 上的三个约定

1. **先给结论再给分数。** 让模型先写一句判断理由，再输出数字，分数的一致性明显更好。
2. **允许打空。** 信息不足时返回 null，而不是硬凑一个 5 分。前端会把空值显示成「等待 AI 打分…」。
3. **每个维度单独评分，禁止互相推导。** 否则模型会把「冲击力」写高之后顺手把其他维度也拉高。

## 人工终选不能省

AI 排序解决的是「从 200 条缩到 30 条」，最后一步仍然由人勾选，上限 15 条。这不是对模型不信任，而是成本考虑：一条错误的选题要花掉整期视频的制作时间，人工确认的几十秒非常划算。

保存终选名单后，流水线优先使用这份名单生成视频：

\`\`\`bash
npm run cli -- video:daily --date 2026-12-30
\`\`\`

## 可解释比准确更重要

我们最初想追求打分准确率，后来发现没法定义「准确」。现在只要求两件事：**分数能解释，排序能复现。** 同一批数据、同一个 Prompt，结果稳定，选题人就知道该信哪一部分、该推翻哪一部分。
`,
    },
    {
      id: 'post-markdown',
      title: '在 Angular 里把 markdown 摘要渲染得又稳又快',
      date: '2026-12-27',
      category: '前端工程',
      tags: ['Angular', 'markdown', '性能'],
      readingTime: 6,
      excerpt:
        '一页几十条摘要，如果每一条都提前渲染 markdown，滚动会明显卡顿。把渲染时机和列表渲染解耦之后，页面体验好了很多。',
      content: `
## 问题：全量渲染的代价

新闻列表一页可能有 60 条数据，每条都带一份 AI 生成的中文摘要。最初的实现是渲染时顺手把 markdown 全部转成 HTML 塞进列表，结果首屏明显变慢，长列表滚动也掉帧。

摘要不是首屏必需信息，用户在点开之前根本不会看。

## 做法一：折叠时不渲染

模板里用 \`*ngIf\` 控制内容节点，展开状态只是列表项上的一个布尔值：

\`\`\`html
<button (click)="toggleSummary(item)">
  {{ item._showSummary ? '收起摘要' : '展开摘要' }}
</button>

<div class="vs-summary" *ngIf="item._showSummary">
  <markdown [data]="item.summary_cn"></markdown>
</div>
\`\`\`

这样一页里真正被解析的 markdown 通常只有 1 到 2 条，首屏成本几乎可以忽略。代价是每次展开都要重新解析，但单条摘要的解析耗时在几十毫秒内，用户感知不到。

## 做法二：给摘要单独做容器

摘要内容不受列表项宽度约束，也不该被列表的 \`overflow\` 裁掉。我们把它放进独立的面板，并限制最大高度：

\`\`\`scss
.vs-summary {
  max-height: 560px;
  overflow: auto;
  word-break: break-word;

  ::ng-deep table {
    display: block;
    max-width: 100%;
    overflow: auto;
  }
}
\`\`\`

\`::ng-deep\` 在这里是必要的，markdown 组件生成的是运行时 DOM，组件样式的作用域属性覆盖不到它。代价是样式具有穿透性，所以只在这个容器内部使用，避免影响全局。

## 做法三：轮询时保留本地状态

AI 打分还在跑的时候，页面会每 5 秒轮询一次。如果直接整体替换数据，用户展开的摘要会立刻收起来，勾选状态也会丢失。

解决办法是合并新旧数据时保留本地字段：

\`\`\`ts
const prevMap = new Map(prevItems.map((it: any) => [it.id, it]));
resp.items = resp.items.map((it: any) => {
  const prev = keepLocal ? prevMap.get(it.id) : undefined;
  return {
    ...it,
    _selected: prev ? prev._selected : it.selected,
    _showSummary: prev ? prev._showSummary : false,
  };
});
\`\`\`

## 小结

这三点都不复杂，但合在一起解决了一个具体问题：**让页面的渲染成本和用户实际关心的内容成正比。**
`,
    },
    {
      id: 'post-echarts',
      title: 'ECharts 动态排名图：让指标趋势一眼可见',
      date: '2026-12-22',
      category: '数据可视化',
      tags: ['ECharts', '可视化', '指标'],
      readingTime: 7,
      excerpt:
        '折线图能看出趋势，却看不出排名变化；排名表能看出名次，却看不出变化过程。动态排名图把两者叠在一起，代价是要在数据结构和动画之间做不少取舍。',
      content: `
## 为什么选动态排名图

世界银行指标面板里，用户最先问的问题永远是「谁在涨、谁在跌」。折线图能回答趋势，但十个国家十条线会挤成一团；静态排名表只能看到某一年的切片，看不出谁在什么时候反超。

动态排名图（bar race）把时间轴压进动画，把名次变化变成柱子的位置变化，这个问题就被一次性解决了。

## 数据结构的取舍

原始数据是「国家 × 年份 × 数值」的三维表，ECharts 的 bar race 需要「年份为帧、国家为分类」的结构。我们在前端做一次转置：

\`\`\`ts
// 值缺失用 null 而不是 0，避免未统计的国家被画成垫底
const frames = years.map((year) => ({
  year,
  values: countries.map((c) => data[c]?.[year] ?? null),
}));
\`\`\`

关键点有两个：

- **不要把缺失值补成 0。** 那会让一个从未上报数据的国家稳定出现在榜尾。
- **颜色按国家固定。** 用 \`colorBy: 'data'\` 配合固定的 id，动画过程中柱子不会因为名次变化而换色。

## 动画时长的经验值

默认配置下动画偏快，一帧只停留几百毫秒，在一段 60 年的数据里观众根本看不清。我们最终把帧间时长定在 600 到 800 毫秒之间，并允许用户暂停。

## 性能注意点

数据量上来以后，两个地方最容易卡：

1. **每帧重新计算排序。** 排序应该在数据准备阶段一次算完，动画只做插值。
2. **图表实例被反复销毁。** 用 \`ngx-echarts\` 时把 \`[autoResize]\` 打开，数据通过 \`[options]\` 更新，不要手动 dispose 重建。

## 现在的样子

指标页左侧是数据源与指标列表，右侧是趋势图与排名图，两者共用同一个年份区间。切指标只换数据，不换组件实例，所以切换几乎是瞬时的。
`,
    },
    {
      id: 'post-pipeline',
      title: '中文摘要流水线：从抓取到落库的取舍',
      date: '2026-12-16',
      category: 'AI 应用',
      tags: ['NestJS', '抓取', '摘要'],
      readingTime: 9,
      excerpt:
        '摘要质量的上限往往不在模型，而在准备工作：正文提取是否干净、去重是否彻底、失败能不能重试。这篇记录流水线的四段结构。',
      content: `
## 四段结构

流水线拆成四段，每一段都能单独运行，便于定位问题：

1. **抓取**：按数据源拉取列表，落原始条目。
2. **清洗**：提取正文、去掉导航和广告、按标题与链接去重。
3. **摘要**：分批调用模型，输出中文标题、摘要和评分。
4. **落库**：写入结果表，同时记录模型版本和耗时。

分段的意义在于失败隔离：模型接口挂了，抓取和清洗照常跑，第二天补摘要即可。

## 正文提取比想象中难

我们试过直接用 DOM 里的 \`<p>\` 拼接，结果不同站点的噪声差异极大。最终用的是「按段落长度过滤 + 保留密度最高的容器」这套传统做法，效果在多数技术站点上已经够用，比引入更重的方案划算。

正文太短（少于 300 字）的条目直接跳过摘要，因为模型没有足够信息，只会输出泛泛而谈的废话。

## 去重：三种情况

- **同一链接**：URL 规范化后比对（去掉 utm 参数、统一协议）。
- **同一事件不同报道**：标题相似度阈值判断，保留信息量大的那条。
- **跨天重复**：按标题建立最近 7 天的索引，命中即跳过。

第三条最容易被忘掉，但它是「同一条新闻连着三天上榜」的唯一解法。

## 失败与重试

模型调用失败不重试同一时刻，而是把条目打上 \`pending\` 标记，下一轮再试。这样能避免短暂的限流把所有并发都浪费在同一次调用上。

同时每条记录保存耗时和 token 数，出现异常时能立刻看出是模型变慢还是数据变多。

## 一个反直觉的结论

把 Prompt 写得更长、要求更多，摘要质量反而下降了。现在的 Prompt 只有三句话：**用中文、不超过 200 字、先讲结论。** 剩下的信息都放在正文里，让模型自己判断。

少即是多，在摘要任务上尤其成立。
`,
    },
    {
      id: 'post-nav',
      title: 'Hash 路由下的单页导航与移动端抽屉',
      date: '2026-12-08',
      category: '前端工程',
      tags: ['Angular', '路由', '响应式'],
      readingTime: 5,
      excerpt:
        '这个站点部署在静态服务器上，没有后端 rewrite 权限，所以路由用 hash 模式。随之而来的是导航状态、移动端抽屉和遮罩层级的一连串小问题。',
      content: `
## 为什么用 hash 路由

静态部署没有 rewrite 权限，\`/video-selection\` 这样的路径刷新会直接 404。\`useHash: true\` 是最省事的解法：

\`\`\`ts
RouterModule.forRoot(routes, {
  useHash: true,
  enableTracing: false,
})
\`\`\`

代价是所有跳转链接要写成 \`#/xxx\` 的形式，导航里的 \`href\` 不能直接用路由路径。

## 导航高亮

因为链接是原生 \`href\`，激活态需要自己判断：

\`\`\`html
<a
  href="#/{{ item.value }}"
  [ngClass]="{ active: router.url.indexOf(item.value) > -1 }"
>
  {{ item.label }}
</a>
\`\`\`

用 \`indexOf\` 而不是相等判断，是因为带参数的路径也要高亮同一项。这有个副作用：\`news\` 会同时匹配到 \`kr-news\`，所以命名时要避免互相包含。

## 移动端抽屉的层级坑

移动端把菜单做成抽屉，遮罩用来点击关闭。第一版把遮罩放在 \`navbar\` 外面，结果抽屉里的菜单点不到。

原因是 \`navbar\` 的 \`position: sticky\` 加 \`z-index\` 创建了新的层叠上下文，遮罩放在外面时层级反而高于抽屉。把遮罩移进 \`navbar\` 内部就正常了——同一层叠上下文里，DOM 顺序决定谁在上面。

## 需要登录才显示的菜单

有些页面要求登录（比如视频日报选题）。导航里用一个标记控制：

\`\`\`ts
{ label: '视频日报选题', value: 'video-selection', auth: true }
\`\`\`

模板里配合 \`*ngIf="!item.auth || isLoggedIn"\`。这样既不暴露入口，也不用为没登录的用户准备一个空页面。

## 小结

hash 路由不是最优解，但在只有静态托管的场景下，它是能立刻工作的解。把它的约束想清楚，后面踩的坑就会少很多。
`,
    },
  ];

  get latestDate(): string {
    return this.posts[0]?.date ?? '';
  }

  get visiblePosts(): BlogPost[] {
    const list =
      this.activeCategory === '全部'
        ? this.posts
        : this.posts.filter((post) => post.category === this.activeCategory);
    return [...list].sort((a, b) => b.date.localeCompare(a.date));
  }

  setCategory(category: string): void {
    this.activeCategory = category;
  }

  toggle(post: BlogPost): void {
    this.expandedId = this.expandedId === post.id ? '' : post.id;
  }

  formatDate(date: string): string {
    const [year, month, day] = (date || '').split('-');
    if (!year || !month || !day) {
      return date;
    }
    return `${year} 年 ${Number(month)} 月 ${Number(day)} 日`;
  }
}
