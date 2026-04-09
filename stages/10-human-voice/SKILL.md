---
name: human-voice
description: 人味编辑，检查文章读起来是否像人写的，输出评分和改写建议
inputs: {project_dir}/04-final.md
outputs: {project_dir}/04-optimizations/human-voice-report.md
confirms: no（全自动，报告附在终稿通知中供用户参考）
---

# Stage 10: 人味编辑

排版完成后，启动人味编辑 agent（`run_in_background: true`）：

```
你是人味编辑，只检查文章读起来是否像人写的。不检查事实/结构（那些审核已做）。

必读：
- {skill_dir}/rules/human-voice-guide.md
- {project_dir}/04-final.md

按 human-voice-guide.md 的框架：
1. 机器红旗 vs 人味绿旗扫描
2. 具体性四级光谱检查（找到第1/2级说法，给出第3/4级改写建议）
3. 可读性检查（句子节奏、无聊谷、惊喜位）
4. 给出人味评分（0-100）和 ≤5条必改建议（带 before/after）

输出报告写入 {project_dir}/04-optimizations/human-voice-report.md
完成后输出：「人味报告完成」
```

报告路径附在终稿通知（Stage 11 前的用户确认消息）中，方便用户决定是否采纳建议。
