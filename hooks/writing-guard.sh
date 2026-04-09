#!/bin/bash
# writing-guard.sh — Claude Code PreToolUse hook
# Intercepts AI writing patterns before they get written to article files
#
# Config: create profile/config.json in your claude-writer directory:
#   {
#     "project_pattern": "my-blog",          (optional: restrict to specific project dir)
#     "file_pattern": "(03-article|04-final|05-titles)\\.md$"  (optional: override file pattern)
#   }
# If no config.json, the hook applies to any file matching the default pattern.

INPUT=$(cat)

FILE_PATH=$(echo "$INPUT" | jq -r '.tool_input.file_path // empty')
PROJECT_DIR=$(echo "$INPUT" | jq -r '.cwd // empty')

# Load config if it exists
SKILL_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CONFIG_FILE="$SKILL_DIR/profile/config.json"

if [[ -f "$CONFIG_FILE" ]]; then
  PROJECT_PATTERN=$(jq -r '.project_pattern // empty' "$CONFIG_FILE" 2>/dev/null)
  FILE_PATTERN=$(jq -r '.file_pattern // empty' "$CONFIG_FILE" 2>/dev/null)
fi

# Default file pattern: article files
FILE_PATTERN="${FILE_PATTERN:-(03-article|04-final|05-titles)\\.md$}"

# If project_pattern is set, only run in matching directories
if [[ -n "$PROJECT_PATTERN" ]] && [[ "$PROJECT_DIR" != *"$PROJECT_PATTERN"* ]]; then
  exit 0
fi

# Only process article files
if [[ -z "$FILE_PATH" ]] || [[ ! "$FILE_PATH" =~ $FILE_PATTERN ]]; then
  exit 0
fi

# Extract content being written
CONTENT=$(echo "$INPUT" | jq -r '.tool_input.content // .tool_input.new_string // empty')

if [[ -z "$CONTENT" ]]; then
  exit 0
fi

FOUND=()

check_pattern() {
  local name="$1"
  local pattern="$2"
  if echo "$CONTENT" | grep -qE "$pattern"; then
    local match
    match=$(echo "$CONTENT" | grep -oE "$pattern" | head -1)
    FOUND+=("[禁用句式] $name: \"$match\"")
  fi
}

# AI writing patterns to block
check_pattern "不是X而是Y" "不是.{0,15}而是"
check_pattern "今天说清楚" "今天.{0,5}说清楚"
check_pattern "先把X说清楚" "先把.{0,10}说清楚"
check_pattern "光说X不够" "光说.{0,10}不够"
check_pattern "说完X开始动手" "说完.{0,15}(开始|动手)"
check_pattern "先别下结论" "先别(下结论|着急)"
check_pattern "这篇不讲" "这篇不讲"
check_pattern "结论先放" "结论先放"
check_pattern "把地基打牢" "(把地基打牢|先打地基)"
check_pattern "为什么这个有用" "为什么这个有用"
check_pattern "还有一层" "还有一层"
check_pattern "简短指代哪块" "[哪那这]块"
check_pattern "简短指代这个东西" "这个东西"

# Meta-narration patterns (telling the reader what you're about to do instead of just doing it)
check_pattern "直接给结论" "直接给结论"
check_pattern "一句话定义" "一句话[定概总]"
check_pattern "这个框架我用来" "这个框架我"
check_pattern "可以跳过" "不感兴趣.{0,5}跳过"
check_pattern "我做了X顺便Y" "我.{0,10}(顺便|顺带).{0,10}(搞清|弄明|发现|了解)"
check_pattern "我装上测了" "我装上.{0,5}(测|试|跑)"
check_pattern "先说X再说Y" "先说.{0,10}再说"

# Banned words (AI filler / corporate speak)
WORDS=("至关重要" "深入探讨" "不可磨灭" "赋能" "闭环" "深耕" "奠定基础" "不仅仅是" "充满活力" "格局" "关键性的" "综上所述" "值得注意的是")
for WORD in "${WORDS[@]}"; do
  if echo "$CONTENT" | grep -qF "$WORD"; then
    FOUND+=("[禁用词] \"$WORD\"")
  fi
done

# Overused verbs (> 5 times signals over-reliance)
for VERB in "跑" "开"; do
  count=$(echo "$CONTENT" | grep -o "$VERB" | wc -l | tr -d ' ')
  if [[ $count -gt 5 ]]; then
    FOUND+=("[词频过高] \"$VERB\" 出现 ${count} 次，命令场景用「运行命令 \`xxx\`」，其他场景换具体动词")
  fi
done

# Banned em-dash (——)
if echo "$CONTENT" | grep -qF "——"; then
  FOUND+=("[禁用符号] 破折号 \"——\"，改用逗号、句号或冒号")
fi

# Consecutive short sentences (3+ sentences ≤15 chars = AI rhythm pattern)
SHORT_COUNT=0
MAX_SHORT=0
IN_CODE_BLOCK=0
while IFS= read -r line; do
  if [[ "$line" =~ ^\`\`\` ]]; then
    (( IN_CODE_BLOCK = 1 - IN_CODE_BLOCK ))
    SHORT_COUNT=0
    continue
  fi
  [[ $IN_CODE_BLOCK -eq 1 ]] && continue
  [[ -z "$line" ]] && SHORT_COUNT=0 && continue
  [[ "$line" =~ ^[#\-\*\>] ]] && SHORT_COUNT=0 && continue
  char_count=$(echo -n "$line" | wc -m)
  if [[ $char_count -le 15 ]]; then
    ((SHORT_COUNT++))
    [[ $SHORT_COUNT -gt $MAX_SHORT ]] && MAX_SHORT=$SHORT_COUNT
  else
    SHORT_COUNT=0
  fi
done <<< "$CONTENT"
if [[ $MAX_SHORT -ge 3 ]]; then
  FOUND+=("[连续短句] 出现 ${MAX_SHORT} 句连续≤15字短句，AI腔特征，请扩写或合并（成语/谚语除外）")
fi

if [[ ${#FOUND[@]} -gt 0 ]]; then
  echo "writing-guard: 命中禁用规则，请改写后重试" >&2
  echo "" >&2
  for ITEM in "${FOUND[@]}"; do
    echo "  • $ITEM" >&2
  done
  exit 2
fi

exit 0
