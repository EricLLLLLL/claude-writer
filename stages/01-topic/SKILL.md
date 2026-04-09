---
name: topic
description: 选题和用户体验收集
inputs: performance-log.md（可选）, weekly-review（可选）
outputs: {project_dir}/00-brief.md
confirms: yes
---

# Stage 01: 选题

## 固定上下文（启动前必读）

读取以下文件（不存在就跳过）：
- `{profile_dir}/account.md` — 账号身份定位
- `{profile_dir}/performance-log.md` — **数据看板**，选题前必看「选题决策规则」章节

---

## 选题来源

并行读取 4 个来源（不存在就跳过）：
- `{project_dir}/../daily-topics/` 最新文件
- `{project_dir}/../weekly-review/` 最新文件 — **重点读「选题建议」章节，优先推荐数据验证方向**
- `{project_dir}/../competitor-analysis/` 最新文件
- `{profile_dir}/performance-log.md` 的「选题决策规则」章节

兜底：3 个来源都不存在 → 调用 topic-scout（`{skill_dir}/../topic-scout/`）实时扫描。

---

## 合规检查

对照 `{profile_dir}/performance-log.md` 做合规检查：
- ❌ 拦截：热点评论/行业纷争/观点类
- ❌ 拦截：当天已发过 1 篇
- ✅ 放行：工具/教程/实操/信息差

---

## 输出

输出 1-3 个选题卡，**等用户确认**，写入 `{project_dir}/00-brief.md`。

---

## Step 2 前置：用户体验收集（工具类必做，选题确认后立即执行）

问用户："你实际用过这个功能吗？踩过什么坑？有截图吗？"

- 用户有体验 → 写入 `{project_dir}/01-research/04-personal-experience.md`，在 `{project_dir}/00-brief.md` 追加 `实测状态: 已验证`
- 用户没用过 → 写入 `{project_dir}/01-research/04-personal-experience.md` 标注「无亲试体验」，不追加实测状态

等用户回复后再启动研究员 agent。
