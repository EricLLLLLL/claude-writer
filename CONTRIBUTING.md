# Contributing to claude-writer

## What's Most Useful

1. **New example profiles** — A new `examples/` directory for a content type we don't have yet (finance, education, travel, etc.)
2. **New platform adapters** — A new `stages/11-publish/adapters/` for a platform (小红书, 掘金, Substack, etc.)
3. **Rules improvements** — Better patterns in `rules/` based on your experience
4. **Bug fixes** — Issues in stage SKILL.md files (wrong file paths, broken logic)

## How Stages Work

Each stage is a self-contained `SKILL.md` file with:
- Frontmatter: `name`, `description`, `inputs`, `outputs`, `confirms` (whether it needs user confirmation)
- The agent prompt that Claude will follow
- References to shared rules files via `{skill_dir}/rules/`

Variables used in stage files:
- `{skill_dir}` — claude-writer installation directory
- `{profile_dir}` — user's profile directory (usually `{skill_dir}/profile/`)
- `{project_dir}` — user's writing project directory (where the article files live)

## Adding a New Platform Adapter

1. Create `stages/11-publish/adapters/{platform}/SKILL.md`
2. Document the required setup (credentials, dependencies)
3. Add a `README.md` explaining how to use it
4. Test it end-to-end before submitting

## Adding a New Example Profile

1. Create `examples/{type}/` with these files:
   - `account.md` — account definition template
   - `style-library.md` — style guide template  
   - `writing-rules.md` — writing rules
   - `experience-log.md` — (can copy from existing example)
2. Add the type to `setup.sh` choices

## Pull Request Guidelines

- Keep PRs focused — one thing per PR
- Test your changes with a real `/writer` run if possible
- Don't change `rules/` files without explaining the writing principle behind the change

## Issues

Use GitHub Issues to report:
- Stage logic bugs
- Missing platform adapters you'd like to see
- Writing rule suggestions
