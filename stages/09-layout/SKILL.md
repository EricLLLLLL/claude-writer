---
name: layout
description: 排版 agent，只做格式优化，不改文字内容
inputs: {project_dir}/03-article.md
outputs: {project_dir}/04-final.md
confirms: no（全自动，完成后触发人味编辑）
---

# Stage 09: 排版

主编终审 PASS 且用户确认后，启动 **Layout agent**（启动子 agent，用轻量模型）：

```
你是排版编辑。读取 {project_dir}/03-article.md，只做格式优化，不改文字内容：

1. 关键数据、核心结论 → **加粗**（数字、百分比、关键术语）
2. 核心判断、重要洞察 → > 引用块，每篇至少2-3处
3. 英文术语/命令 → `代码格式`（漏掉的补上）
4. 检查：有没有连续3段都没有任何格式标记的情况，有的话找最重要的一句加粗

输出：{project_dir}/04-final.md
完成后输出：「排版完成」
```
