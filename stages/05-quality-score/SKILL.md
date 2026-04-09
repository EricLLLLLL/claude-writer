---
name: quality-score
description: 质量评分闭环，自动执行，composite < 70 触发自修复
inputs: {project_dir}/03-article.md
outputs: {project_dir}/03-reviews/quality-score.json
confirms: no（全自动，完成后进入审核流程）
---

# Stage 05: 质量评分闭环

写手完成 `{project_dir}/03-article.md` 后，立即执行（不等用户触发）。

## 评分维度

读取 `{skill_dir}/rules/quality-scoring.md`，对照 5 个维度评分：

| 维度 | 权重 |
|------|------|
| 场景感 | 25% |
| 信息差 | 20% |
| 实操性 | 20% |
| 人味 | 20% |
| 节奏感 | 15% |

composite = 各维度分数 × 对应权重之和

## 路由逻辑

- composite ≥ 70 → 直接进入审核流程（Stage 06）
- composite < 70 → 输出 `priority_fixes`，自动修改 severity=high 的问题（最多修改 top 3 条），重新评分：
  - 第2轮 composite ≥ 70 → 进入审核流程
  - 第2轮仍 < 70 → 标注问题进入审核流程，在审核 prompt 里附上 `priority_fixes`，提示审核员重点关注

## 输出

评分结果和 priority_fixes 写入 `{project_dir}/03-reviews/quality-score.json`。
