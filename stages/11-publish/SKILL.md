---
name: publish
description: 终稿确认、标题生成、SEO 优化、发布、复盘
inputs: {project_dir}/04-final.md, {project_dir}/03-article.md（diff 用）
outputs: {project_dir}/05-titles.md, {project_dir}/04-user-edit.md, {project_dir}/06-published/
confirms: yes（终稿确认 + 标题选择）
---

# Stage 11: 发布

## 终稿确认（★用户确认节点）

告知用户："终稿已就绪，请确认 `{project_dir}/04-final.md`。人味报告在 `{project_dir}/04-optimizations/human-voice-report.md`，可选择采纳建议。"

用户确认或修改后说"改完了"：
1. 将当前 `{project_dir}/04-final.md` 存为 `{project_dir}/04-user-edit.md`

---

## diff 提炼（硬流程，自动执行，不可跳过）

对比 `{project_dir}/03-article.md`（AI初稿）和 `{project_dir}/04-user-edit.md`（用户最终版）：
- 用户删掉的内容 → 提炼为 ❌ 条目
- 用户加回/新增的内容 → 提炼为 ✅ 条目
- 用户改写的段落/措辞 → 分析原因，提炼为规律

追加到 `{profile_dir}/experience-log.md` 的「踩坑记录」，格式：
```
### 第N篇：YYYY-MM-DD-slug（diff 提炼）
❌ **问题描述**（具体例子）→ 用户操作
→ 下次怎么做
✅ **成功做法**（具体例子）
→ 下次延续
```

---

## 标题生成（★用户确认节点）

生成5个标题候选写入 `{project_dir}/05-titles.md`，**等用户选择**：
- 必须带数字，数字放前面
- 可加感叹号
- 禁止震惊体和空泛大词

### SEO 优化（标题生成后自动执行）

读取 `{skill_dir}/rules/seo-rules.md`，对 `{project_dir}/04-final.md` + `{project_dir}/05-titles.md` 做以下检查，结果**追加到 `{project_dir}/05-titles.md`** 末尾，与标题一起等用户确认：

**1. 标题 SEO 检查**
- 每个标题标注：字数 + 策略类型（数字/信息差/反直觉/痛点）
- 长度不在 20-28 字范围的标注警告

**2. 摘要候选**（生成 3 个）
- ≤54 中文字
- 包含核心关键词
- 不重复标题

**3. 标签推荐**（5 个）
- 2 行业大词 + 2 热点词 + 1 长尾词

**4. 正文关键词检查**
- 核心关键词是否在前 200 字内出现
- H2 标题是否包含关键词
- 只输出检查结果，不自动修改正文

---

## 发布前检查

1. 读取 `{profile_dir}/performance-log.md`，找最近一篇发布时间
2. 同天已发过 1 篇 → **拦截**，告知用户"今天已发过一篇，建议明天发"
3. 上篇发布不足 12 小时 → 提醒用户考虑间隔

---

## 发布执行

通过检查后，调用发布 adapter：
- **微信公众号**：使用 `{skill_dir}/stages/11-publish/adapters/wechat/` 适配器
- **通用 Markdown**：使用 `{skill_dir}/stages/11-publish/adapters/markdown/` 适配器

产出存入 `{project_dir}/06-published/`

---

## 复盘（发布后用户告知阅读量时触发）

按阅读量判断：
- **高阅读（≥1000）**：
  - 存入 `{profile_dir}/past-articles/`，front matter 模板：
    ```markdown
    ---
    title: 文章标题
    date: YYYY-MM-DD
    reads: 阅读量
    performance: 精选
    type: 工具教程/实操/信息差（选一）
    key_factors: 成功因素一句话
    ---
    ```
  - 追加成功规律到 `{profile_dir}/experience-log.md` 的「成功规律」章节
  - 每累积3篇高阅读文章 → 提示用户运行 weekly-review 更新风格库
- **一般阅读（100-999）**：仅更新 `{profile_dir}/performance-log.md`，记录文章类型和数据
- **低阅读（<100）**：更新 performance-log，分析可能原因（选题/标题/时机），追加到 `{profile_dir}/experience-log.md` 待观察章节
