// 站点配置（请按 README 指引替换为你自己的信息）
window.SITE_CONFIG = {
  siteTitle: '《X》',
  authorDisplayName: '随心随笔',
  description: '一个用 GitHub Pages 发布的书籍网站（静态站点）。',

  // 阅读风格：classic(古典纸书) / modern(现代文艺)
  readingStyleDefault: 'classic',

  // 预计阅读速度（中文字符/分钟），用于计算阅读时间
  readingSpeedCpm: 450,

  // 章节清单（目录页与阅读页使用）
  chapters: [
    { id: 'ch-01', title: '第 1 章：示例章节', file: 'chapters/ch-01.md' },
    { id: 'ch-02', title: '第 2 章：继续示例', file: 'chapters/ch-02.md' },
    { id: 'ch-03', title: '第 3 章：尾声（示例）', file: 'chapters/ch-03.md' },
  ],

  // Giscus 配置（必须在 GitHub 仓库启用 Discussions，并安装 giscus app 后填入）
  // 参考：https://giscus.app
  giscus: {
    enabled: true,
    repo: 'YOUR_GITHUB_OWNER/YOUR_REPO',
    repoId: 'YOUR_REPO_ID',
    category: 'General',
    categoryId: 'YOUR_CATEGORY_ID',
    lang: 'zh-CN',
    themeLight: 'light',
    themeDark: 'dark',
    inputPosition: 'top',
  },

  // giscus 映射：我们用 mapping=specific + term
  // - 总讨论区：term = 'general'
  // - 章节讨论：term = 'chapter:<chapterId>'
  giscusTerms: {
    general: 'general',
    chapterPrefix: 'chapter:'
  },

  sponsor: {
    headline: '如果你喜欢这本书，欢迎赞助支持 ❤️',
    crypto: [
      { label: 'BTC', address: 'bc1qxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx' },
      { label: 'ETH', address: '0x0000000000000000000000000000000000000000' },
      { label: 'USDT(TRC20)', address: 'Txxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx' },
    ],
    // 赞助二维码图片（放在 /assets/img 下）
    qrImages: [
      { alt: '赞助二维码示例 1', src: 'assets/img/qr-placeholder-1.svg' },
      { alt: '赞助二维码示例 2', src: 'assets/img/qr-placeholder-2.svg' },
    ],
  }
};
