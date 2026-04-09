#!/bin/bash
# install-hooks.sh — Register claude-writer hooks in Claude Code settings
#
# Usage: ./install-hooks.sh
# What it does:
#   1. Finds your Claude Code settings.json
#   2. Adds writing-guard.sh as a PreToolUse hook
#   3. Creates profile/config.json if it doesn't exist

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SKILL_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
HOOK_PATH="$SCRIPT_DIR/writing-guard.sh"

# Make hook executable
chmod +x "$HOOK_PATH"

# Find Claude Code settings
SETTINGS_FILE="$HOME/.claude/settings.json"
if [[ ! -f "$SETTINGS_FILE" ]]; then
  echo "Creating $SETTINGS_FILE..."
  mkdir -p "$HOME/.claude"
  echo '{}' > "$SETTINGS_FILE"
fi

echo "Installing writing-guard hook..."

# Add hook to settings.json using jq
HOOK_ENTRY=$(cat <<EOF
{
  "matcher": "Write|Edit",
  "hooks": [
    {
      "type": "command",
      "command": "$HOOK_PATH"
    }
  ]
}
EOF
)

# Check if hook already exists
if grep -q "writing-guard.sh" "$SETTINGS_FILE" 2>/dev/null; then
  echo "✓ writing-guard hook already installed (updating path...)"
  # Update existing hook path
  jq --arg hook "$HOOK_PATH" \
    '(.hooks.PreToolUse // []) |= map(if .hooks[0].command | contains("writing-guard") then .hooks[0].command = $hook else . end)' \
    "$SETTINGS_FILE" > "$SETTINGS_FILE.tmp" && mv "$SETTINGS_FILE.tmp" "$SETTINGS_FILE"
else
  # Add new hook
  jq --argjson hook "$HOOK_ENTRY" \
    '.hooks.PreToolUse = ((.hooks.PreToolUse // []) + [$hook])' \
    "$SETTINGS_FILE" > "$SETTINGS_FILE.tmp" && mv "$SETTINGS_FILE.tmp" "$SETTINGS_FILE"
  echo "✓ writing-guard hook installed"
fi

# Create profile/config.json if it doesn't exist
PROFILE_DIR="$SKILL_DIR/profile"
CONFIG_FILE="$PROFILE_DIR/config.json"
mkdir -p "$PROFILE_DIR"

if [[ ! -f "$CONFIG_FILE" ]]; then
  cat > "$CONFIG_FILE" <<EOF
{
  "project_pattern": "",
  "file_pattern": "(03-article|04-final|05-titles)\\.md$"
}
EOF
  echo "✓ Created profile/config.json (edit to restrict hook to specific project dirs)"
fi

echo ""
echo "✅ Hooks installed successfully."
echo ""
echo "The writing-guard hook will intercept AI writing patterns in these files:"
echo "  - 03-article.md, 04-final.md, 05-titles.md"
echo ""
echo "To restrict to a specific project directory, edit profile/config.json:"
echo '  "project_pattern": "my-blog-folder"'
