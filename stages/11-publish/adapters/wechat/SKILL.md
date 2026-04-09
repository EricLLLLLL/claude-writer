# WeChat Adapter

发布到微信公众号的适配器。

## 前置条件

- `config/wechat.env` 存在，包含 WECHAT_APP_ID 和 WECHAT_APP_SECRET
- SSH 隧道运行中（如果通过 VPS 代理）

## 执行

1. 排版：运行 `{skill_dir}/stages/11-publish/adapters/wechat/export.js {project_dir}/04-final.md`
2. 发布草稿：`node {skill_dir}/stages/11-publish/adapters/wechat/publish-draft.mjs {project_dir}/04-final.html`

## 输出

- `{project_dir}/06-published/04-final.html`
- 微信公众号草稿（需到后台手动发布）
