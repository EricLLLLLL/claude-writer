#!/bin/bash
# claude-writer setup — copies an example profile and installs hooks
#
# Usage:
#   ./setup.sh                      # Interactive (asks which profile)
#   ./setup.sh --type tech-blogger  # Use a specific example profile
#   ./setup.sh --type lifestyle-writer
#   ./setup.sh --type newsletter-author

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  claude-writer setup"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Parse --type argument
PROFILE_TYPE=""
while [[ $# -gt 0 ]]; do
  case $1 in
    --type)
      PROFILE_TYPE="$2"
      shift 2
      ;;
    *)
      shift
      ;;
  esac
done

# If no type given, ask
if [[ -z "$PROFILE_TYPE" ]]; then
  echo "Which profile template would you like to start with?"
  echo ""
  echo "  1) tech-blogger      — Technical tutorials, dev tools, coding content"
  echo "  2) lifestyle-writer  — Lifestyle, consumer, experience-driven content"
  echo "  3) newsletter-author — Long-form newsletter / email list content"
  echo ""
  read -rp "Enter number (1-3): " choice
  case $choice in
    1) PROFILE_TYPE="tech-blogger" ;;
    2) PROFILE_TYPE="lifestyle-writer" ;;
    3) PROFILE_TYPE="newsletter-author" ;;
    *) echo "Invalid choice. Using tech-blogger."; PROFILE_TYPE="tech-blogger" ;;
  esac
fi

EXAMPLE_DIR="$SCRIPT_DIR/examples/$PROFILE_TYPE"
if [[ ! -d "$EXAMPLE_DIR" ]]; then
  echo "Error: example profile '$PROFILE_TYPE' not found in examples/"
  exit 1
fi

PROFILE_DIR="$SCRIPT_DIR/profile"
mkdir -p "$PROFILE_DIR"

# Copy example files if profile doesn't already exist
if [[ -f "$PROFILE_DIR/account.md" ]]; then
  echo "⚠️  profile/ already exists. Overwrite? (y/N)"
  read -rp "> " confirm
  if [[ "$confirm" != "y" && "$confirm" != "Y" ]]; then
    echo "Skipping profile copy."
  else
    cp -r "$EXAMPLE_DIR/." "$PROFILE_DIR/"
    echo "✓ Profile copied from examples/$PROFILE_TYPE/"
  fi
else
  cp -r "$EXAMPLE_DIR/." "$PROFILE_DIR/"
  echo "✓ Profile copied from examples/$PROFILE_TYPE/"
fi

# Install hooks
echo ""
echo "Installing Claude Code hooks..."
bash "$SCRIPT_DIR/hooks/install-hooks.sh"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "  1. Edit profile/account.md — fill in your account name and audience"
echo "  2. Edit profile/style-library.md — describe your writing style"
echo "  3. In Claude Code, run: /writer setup"
echo "     (for interactive style analysis from your existing articles)"
echo ""
echo "Or just start writing:"
echo "  cd your-writing-project/"
echo "  claude"
echo "  > /writer"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
