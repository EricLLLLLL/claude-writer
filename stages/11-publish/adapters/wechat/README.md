# WeChat Public Account Adapter

Publish articles to WeChat public account (微信公众号).

## Setup

1. Create `config/wechat.env` in your claude-writer root:

```bash
WECHAT_APP_ID=your_app_id
WECHAT_APP_SECRET=your_app_secret
```

2. If you need to go through a VPS proxy (IP whitelist):
```bash
# Start SSH tunnel first
ssh -L 8888:localhost:8888 -N -f your-vps
```

## Usage

### Layout (Markdown → WeChat HTML)

```bash
node stages/11-publish/adapters/wechat/scripts/export-wechat.js path/to/04-final.md
# Output: path/to/04-final.html
```

### Publish Draft

```bash
# With proxy
HTTPS_PROXY=http://localhost:8888 HTTP_PROXY=http://localhost:8888 \
  node stages/11-publish/adapters/wechat/scripts/publish-draft.mjs path/to/04-final.html

# Without proxy (if your IP is whitelisted)
node stages/11-publish/adapters/wechat/scripts/publish-draft.mjs path/to/04-final.html
```

Title, author, and summary are auto-extracted from the article. Use `--title` / `--author` to override.

## Customize Theme

Edit `themes/default.css` to change the article styling.
The default theme is a clean blue style suitable for most content.

## IP Whitelist

WeChat API requires IP whitelisting. Add your server IP in:
WeChat Official Account Platform → 设置与开发 → 基本配置 → IP白名单
