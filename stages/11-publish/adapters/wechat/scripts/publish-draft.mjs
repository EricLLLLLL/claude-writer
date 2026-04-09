#!/usr/bin/env node
/**
 * 将 .wechat.html 发布到微信公众号草稿箱
 *
 * 用法:
 *   node scripts/publish-draft.mjs <input.wechat.html> --title "文章标题" [--cover /path/cover.jpg]
 *
 * 环境变量:
 *   WECHAT_APP_ID      微信公众号 AppID
 *   WECHAT_APP_SECRET  微信公众号 AppSecret
 *
 * 依赖:
 *   npm install @wenyan-md/core
 */

import { readFileSync, mkdirSync } from 'fs';
import { homedir } from 'os';

// 确保 wenyan-md 配置目录存在（避免 upload-cache 写入失败）
mkdirSync(`${homedir()}/.config/wenyan-md`, { recursive: true });
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { ProxyAgent, setGlobalDispatcher } from 'undici';

const __dirname = dirname(fileURLToPath(import.meta.url));

// 解析参数
const args = process.argv.slice(2);
if (args.length === 0 || args[0] === '--help') {
  console.log('用法: node scripts/publish-draft.mjs <input.wechat.html> --title "文章标题" [--cover /path/cover.jpg]');
  process.exit(0);
}

const inputFile = args[0];
let title = '';
let cover = '';
let author = '廖磊AI编程';
let proxy = process.env.HTTPS_PROXY || process.env.https_proxy || '';

for (let i = 1; i < args.length; i++) {
  if (args[i] === '--title' && args[i + 1]) title = args[++i];
  if (args[i] === '--cover' && args[i + 1]) cover = args[++i];
  if (args[i] === '--author' && args[i + 1]) author = args[++i];
  if (args[i] === '--proxy' && args[i + 1]) proxy = args[++i];
}

if (proxy) {
  setGlobalDispatcher(new ProxyAgent(proxy));
  console.log(`[代理] 使用代理: ${proxy}`);
}

// 读取 .wechat.html，提取 <section id="nice"> 内容
const raw = readFileSync(resolve(process.cwd(), inputFile), 'utf-8');

// 自动提取 description（来自 export 写入的 HTML 注释）
let digest = '';
const descMatch = raw.match(/<!--\s*description:\s*(.+?)\s*-->/);
if (descMatch) digest = descMatch[1].trim().slice(0, 120);

// 自动提取标题（如未传 --title，从 H1 提取）
if (!title) {
  const h1Match = raw.match(/<h1[^>]*>[\s\S]*?<span[^>]*class="content"[^>]*>([\s\S]*?)<\/span>/i)
    || raw.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  if (h1Match) {
    title = h1Match[1].replace(/<[^>]+>/g, '').trim();
  }
  if (!title) {
    console.error('❌ 无法从 HTML 提取标题，请手动传 --title "文章标题"');
    process.exit(1);
  }
}

// 提取文章正文（section#nice 或整个 body）
// 注意：内容中有嵌套 <section> 标签，不能用非贪婪正则，需要按深度计数找真正的外层结束标签
let content = '';
const niceStart = raw.search(/<section[^>]+id=["']nice["']/i);
if (niceStart >= 0) {
  let depth = 0, i = niceStart;
  while (i < raw.length) {
    if (raw.slice(i, i + 8).toLowerCase() === '<section') { depth++; i += 8; }
    else if (raw.slice(i, i + 10).toLowerCase() === '</section>') {
      depth--;
      if (depth === 0) { content = raw.slice(niceStart, i + 10); break; }
      i += 10;
    } else { i++; }
  }
}
if (!content) {
  // 降级：提取 body 内容
  const bodyMatch = raw.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  content = bodyMatch ? bodyMatch[1] : raw;
  console.warn('⚠️  未找到 section#nice，使用 body 内容');
}

if (!content.trim()) {
  console.error('❌ 提取到的文章内容为空');
  process.exit(1);
}

// 去掉正文中的 H1（标题已单独设置，正文不需要重复）
content = content.replace(/<h1[^>]*>[\s\S]*?<\/h1>/i, '');

// 去掉 <ul>/<ol> 上的 list-style-type（WeChat 会把它渲染成容器自身的 bullet）
content = content.replace(/(<(?:ul|ol)[^>]+style="[^"]*?)list-style-type:[^;]+;?\s*/gi, '$1');

// 去掉 <ul>/<ol> 开头的空白（WeChat 把换行文本节点渲染成空 bullet）
content = content.replace(/(<(?:ul|ol)[^>]*>)\s+(<li)/gi, '$1$2');

// 去掉裸域名链接（如 https://mp.weixin.qq.com 没有具体路径的占位链接，WeChat API 拒绝 45166）
content = content.replace(/ href="https?:\/\/[a-z0-9.-]+\.[a-z]{2,}\/?"(?=[ >])/gi, (match, offset, str) => {
  // 只移除没有具体路径的链接（路径为空或仅为 /）
  const href = match.match(/href="([^"]+)"/)?.[1] || '';
  try {
    const url = new URL(href);
    if (!url.pathname || url.pathname === '/') return '';
  } catch {}
  return match;
});

// 解码 img src 中的 URL 编码（markdown 渲染器会将路径中的空格编码为 %20，
// 但 wenyan-core 把 src 当文件路径读取，需要还原为真实路径）
content = content.replace(/(<img[^>]+src=")([^"]+)(")/g, (match, pre, src, post) => {
  try {
    return pre + decodeURI(src) + post;
  } catch (e) {
    return match;
  }
});

// 发布
const { publishToWechatDraft } = await import('@wenyan-md/core/wrapper');

console.log(`[发布] 标题: ${title}`);
console.log(`[发布] 作者: ${author}`);
console.log(`[发布] 摘要: ${digest || '（无）'}`);
console.log(`[发布] 封面: ${cover || '（使用正文第一张图）'}`);
console.log(`[发布] 内容长度: ${content.length} 字符`);

try {
  const result = await publishToWechatDraft(
    {
      title,
      content,
      cover: cover || undefined,
      author: author || undefined,
      digest: digest || undefined,
    },
    {
      appId: process.env.WECHAT_APP_ID,
      appSecret: process.env.WECHAT_APP_SECRET,
      relativePath: resolve(process.cwd(), dirname(inputFile)),
    }
  );
  console.log('✅ 发布成功！');
  console.log(JSON.stringify(result, null, 2));
} catch (err) {
  console.error('❌ 发布失败:', err.message || JSON.stringify(err, Object.getOwnPropertyNames(err)));
  process.exit(1);
}
