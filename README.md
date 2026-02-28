# 书籍网站（GitHub Pages + Markdown 阅读 + Giscus 讨论）

作者显示名：**随心随笔**（可在 `config/site.config.js` 修改）

本项目是一个**纯静态网站**，可直接部署到 **GitHub Pages**：
- 主页（自我介绍）
- 书籍目录 + 阅读页（Markdown 渲染）
- 讨论区（总讨论区 + 按章节讨论，基于 GitHub Discussions 的 giscus）
- 赞助页（加密货币地址 + 二维码占位）

---

## 1. 上传到 GitHub 并开启 Pages

1) 在 GitHub 新建一个仓库（例如：`my-book`）
2) 把本压缩包解压后的所有文件上传到仓库根目录
3) 进入仓库：`Settings` → `Pages`
4) `Build and deployment` 选择：
   - Source: **Deploy from a branch**
   - Branch: **main**（或 master）
   - Folder: **/ (root)**
5) 保存后等待 1~2 分钟，GitHub 会给你一个访问地址：
   - 常见形式：`https://<username>.github.io/<repo>/`

> 如果你希望使用 `https://<username>.github.io/` 这种根域名形式，需要把仓库命名为 `<username>.github.io`。

---

## 2. 配置书的目录与章节

- 章节文件放在：`book/chapters/`，每章一个 `.md`
- 章节清单在：`config/site.config.js`

---

## 3. 阅读体验（已内置）

### 主题（4 套）
- 明 / 暗 / 羊皮纸 / 绿色护眼

### 风格（2 套）
- 古典纸书：宋体/衬线更浓、首行缩进、纸纹更明显、花饰
- 现代文艺：极简留白、弱对比、段落更舒展

### 沉浸模式
- 快捷键：`I`

### 书签与进度
- 自动记住阅读位置
- 可添加书签（本地保存）
- 主页与目录页显示“继续阅读”

### 搜索
- 目录页支持按标题过滤
- 目录页支持全文搜索（会逐章加载并生成结果）
- 打开搜索结果会在阅读页高亮关键词

### 快捷键
- `[ / ]` 调整字号
- `M` 切换阅读风格
- `T` 切换主题
- `I` 切换沉浸模式
- `← / →` 上一章 / 下一章

---

## 4. 配置讨论区（Giscus）

### 4.1 启用 Discussions
在仓库 `Settings` → `Features` 勾选 **Discussions**。

### 4.2 安装 giscus app
打开 https://giscus.app 按指引授权并选择你的仓库。

### 4.3 填入配置
把 giscus 生成的 `repoId`、`categoryId` 填入 `config/site.config.js`。

> 本项目把 **总讨论区** 固定为 term=`general`，把 **章节讨论** 固定为 term=`chapter:<chapterId>`，可确保每章有独立讨论串。

---

祝你写作顺利！
