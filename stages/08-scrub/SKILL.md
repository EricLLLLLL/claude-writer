---
name: scrub
description: 去AI清洗，主编终审 PASS 后自动执行，输出 scrub 统计报告
inputs: {project_dir}/03-article.md
outputs: {project_dir}/03-article.md（原地覆盖）
confirms: no（全自动）
---

# Stage 08: Scrub 去AI清洗

主编终审 PASS 后，排版之前，对 `{project_dir}/03-article.md` 执行独立清洗。

## 执行步骤

读取 `{skill_dir}/rules/scrub-rules.md`，依次执行：

1. **减法扫描**：逐条 grep 禁用符号/句式/词汇，命中就改（破折号、AI腔句式、禁用词、简短指代等）
2. **加法检查**：成语≥2、幽默≥1、口语化语气词≥2，不够就补
3. **格式清洗**：英文引语翻译、多余空行压缩、相对日期换算

## 输出

输出 Scrub 统计报告（命中条数、修改项列表），原地覆盖 `{project_dir}/03-article.md`。
