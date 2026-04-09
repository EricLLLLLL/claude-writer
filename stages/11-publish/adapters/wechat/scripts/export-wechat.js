#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright');

const DEFAULT_STYLE_FILE = path.resolve(__dirname, '..', 'themes', 'liaolei-zhihu.css');
const DEFAULT_CODE_THEME = 'monokai';
const DEFAULT_CONFIG_NAME = '.mdnice-wechat-export.json';
const DEFAULT_MIRROR_ROOT = path.resolve(__dirname, '..', 'site-mirror', 'markdown.com.cn');
const ALLOWED_CONFIG_KEYS = new Set(['styleFile', 'codeTheme', 'disableStyle', 'mirrorRoot']);

function printUsage() {
  console.log([
    '用法:',
    '  node scripts/export-wechat.js <input.md> [output.html|-] [--config path] [--style-file path] [--code-theme name] [--mirror-root path]',
    '',
    '示例:',
    '  node scripts/export-wechat.js ./demo.md ./demo.wechat.html',
    '  node scripts/export-wechat.js ./demo.md --config ./.mdnice-wechat-export.json',
    '  node scripts/export-wechat.js ./demo.md --style-file ./my.css --code-theme monokai',
    '',
    '默认行为:',
    `  - 自动读取配置: ${DEFAULT_CONFIG_NAME} (若存在)`,
    `  - 排版主题: 自定义 (${DEFAULT_STYLE_FILE})`,
    `  - 代码主题: ${DEFAULT_CODE_THEME}`,
  ].join('\n'));
}

function contentTypeByExt(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case '.html': return 'text/html; charset=utf-8';
    case '.css': return 'text/css; charset=utf-8';
    case '.js': return 'application/javascript; charset=utf-8';
    case '.json': return 'application/json; charset=utf-8';
    case '.svg': return 'image/svg+xml';
    case '.png': return 'image/png';
    case '.jpg':
    case '.jpeg': return 'image/jpeg';
    case '.gif': return 'image/gif';
    case '.ico': return 'image/x-icon';
    case '.woff': return 'font/woff';
    case '.woff2': return 'font/woff2';
    case '.ttf': return 'font/ttf';
    default: return 'application/octet-stream';
  }
}

function startStaticServer(rootDir) {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        const url = new URL(req.url, 'http://127.0.0.1');
        let reqPath = decodeURIComponent(url.pathname);
        if (reqPath.endsWith('/')) {
          reqPath += 'index.html';
        }

        const safePath = path.normalize(reqPath).replace(/^\/+/, '');
        const fullPath = path.resolve(rootDir, safePath);
        if (!fullPath.startsWith(path.resolve(rootDir))) {
          res.statusCode = 403;
          res.end('Forbidden');
          return;
        }

        fs.stat(fullPath, (err, stat) => {
          if (err || !stat.isFile()) {
            res.statusCode = 404;
            res.end('Not Found');
            return;
          }

          res.setHeader('Content-Type', contentTypeByExt(fullPath));
          fs.createReadStream(fullPath).pipe(res);
        });
      } catch (err) {
        res.statusCode = 500;
        res.end(String(err));
      }
    });

    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      resolve(server);
    });
  });
}

function defaultOutputPath(inputPath) {
  const dir = path.dirname(inputPath);
  const base = path.basename(inputPath, path.extname(inputPath));
  return path.join(dir, `${base}.wechat.html`);
}

function readConfigFile(configPath) {
  if (!fs.existsSync(configPath)) {
    throw new Error(`配置文件不存在: ${configPath}`);
  }

  let parsed;
  try {
    const raw = fs.readFileSync(configPath, 'utf8');
    parsed = JSON.parse(raw);
  } catch (err) {
    throw new Error(`配置文件 JSON 解析失败: ${configPath}`);
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error(`配置文件内容必须是对象: ${configPath}`);
  }

  const unknownKeys = Object.keys(parsed).filter((key) => !ALLOWED_CONFIG_KEYS.has(key));
  if (unknownKeys.length > 0) {
    throw new Error(`配置文件包含未知字段: ${unknownKeys.join(', ')}`);
  }

  return parsed;
}

function firstDefined(...values) {
  for (const value of values) {
    if (value !== undefined && value !== null) {
      return value;
    }
  }
  return undefined;
}

function resolvePathFromBase(filePath, baseDir) {
  if (!filePath) {
    return filePath;
  }
  return path.isAbsolute(filePath) ? filePath : path.resolve(baseDir, filePath);
}

function loadConfig({ cwd, configArg }) {
  const explicitPath = configArg ? path.resolve(cwd, configArg) : null;
  const implicitPath = path.resolve(cwd, DEFAULT_CONFIG_NAME);
  const configPath = explicitPath || (fs.existsSync(implicitPath) ? implicitPath : null);

  if (!configPath) {
    return { config: {}, configPath: null };
  }

  const config = readConfigFile(configPath);
  return { config, configPath };
}

function parseArgs(argv) {
  const options = {
    inputArg: null,
    outputArg: null,
    configArg: null,
    styleFileArg: undefined,
    codeTheme: undefined,
    disableStyle: undefined,
    mirrorRootArg: undefined,
    stripTitle: false,
    help: false,
  };
  const positional = [];

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      options.help = true;
      continue;
    }
    if (arg === '--config') {
      const value = argv[i + 1];
      if (!value || value.startsWith('--')) {
        throw new Error('参数 --config 缺少文件路径');
      }
      options.configArg = value;
      i += 1;
      continue;
    }
    if (arg === '--style-file') {
      const value = argv[i + 1];
      if (!value || value.startsWith('--')) {
        throw new Error('参数 --style-file 缺少文件路径');
      }
      options.styleFileArg = value;
      i += 1;
      continue;
    }
    if (arg === '--code-theme') {
      const value = argv[i + 1];
      if (!value || value.startsWith('--')) {
        throw new Error('参数 --code-theme 缺少主题名');
      }
      options.codeTheme = value;
      i += 1;
      continue;
    }
    if (arg === '--no-style') {
      options.disableStyle = true;
      continue;
    }
    if (arg === '--strip-title') {
      options.stripTitle = true;
      continue;
    }
    if (arg === '--mirror-root') {
      const value = argv[i + 1];
      if (!value || value.startsWith('--')) {
        throw new Error('参数 --mirror-root 缺少目录路径');
      }
      options.mirrorRootArg = value;
      i += 1;
      continue;
    }
    if (arg.startsWith('--')) {
      throw new Error(`未知参数: ${arg}`);
    }
    positional.push(arg);
  }

  if (positional.length > 2) {
    throw new Error(`参数过多: ${positional.slice(2).join(' ')}`);
  }

  options.inputArg = positional[0] || null;
  options.outputArg = positional[1] || null;
  return options;
}

async function applyCustomMarkdownStyle(page, cssText) {
  await page.evaluate((style) => {
    const styleNode = document.getElementById('markdown-theme');
    if (!styleNode) {
      throw new Error('未找到 markdown-theme 样式节点');
    }
    styleNode.textContent = style;
    window.localStorage.setItem('style', style);
  }, cssText);
}

async function applyCodeTheme(page, themeName) {
  const normalized = String(themeName || '').trim().toLowerCase();
  if (!normalized) {
    return;
  }

  const triggers = page.locator('.nice-navbar .ant-dropdown-trigger');
  const triggerCount = await triggers.count();
  if (triggerCount === 0) {
    throw new Error('未找到代码主题下拉按钮');
  }

  let found = false;
  for (let i = triggerCount - 1; i >= 0; i -= 1) {
    await triggers.nth(i).click({ timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(150);

    found = await page.evaluate((target) => {
      const normalizeText = (text) => text.replace(/\s+/g, ' ').trim().toLowerCase();
      const nameNodes = Array.from(document.querySelectorAll('.nice-codetheme-item-name'));
      const matched = nameNodes.find((node) => {
        const text = normalizeText(node.textContent || '');
        return text === target || text.includes(target);
      });
      if (!matched) {
        return false;
      }
      const menuItem = matched.closest('.ant-dropdown-menu-item');
      if (!menuItem) {
        return false;
      }
      menuItem.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      menuItem.click();
      return true;
    }, normalized);

    if (found) {
      break;
    }

    await page.keyboard.press('Escape').catch(() => {});
    await page.waitForTimeout(80);
  }

  if (!found) {
    throw new Error(`未找到代码主题: ${themeName}`);
  }

  await page.waitForFunction(() => {
    const node = document.getElementById('code-theme');
    return !!node && typeof node.textContent === 'string' && node.textContent.trim().length > 0;
  }, { timeout: 5000 });
}

async function exportWechatHtml({ markdown, editorUrl, customStyle, codeTheme }) {
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        console.error('[browser:error]', msg.text());
      }
    });

    await page.addInitScript(({ mdText, styleText }) => {
      try {
        window.localStorage.setItem('content', mdText);
        if (styleText) {
          window.localStorage.setItem('style', styleText);
        }
      } catch (_) {
        // ignore
      }
    }, { mdText: markdown, styleText: customStyle || '' });

    await page.goto(editorUrl, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.CodeMirror', { timeout: 15000 });
    await page.waitForSelector('.nice-btn-wechat', { timeout: 15000 });

    if (customStyle) {
      await applyCustomMarkdownStyle(page, customStyle);
    }
    if (codeTheme) {
      await applyCodeTheme(page, codeTheme);
    }

    await page.evaluate(() => {
      if (!window.__wechatHookPatched) {
        window.__wechatHookPatched = true;
        const originalAdd = document.addEventListener.bind(document);
        document.addEventListener = function (type, listener, options) {
          if (type === 'copy' && typeof listener === 'function') {
            const wrapped = function (event) {
              listener.call(this, event);
              try {
                const html = event.clipboardData && event.clipboardData.getData('text/html');
                const text = event.clipboardData && event.clipboardData.getData('text/plain');
                window.__wechatCopiedHtml = html || text || '';
              } catch (_) {
                window.__wechatCopiedHtml = '';
              }
            };
            return originalAdd(type, wrapped, options);
          }
          return originalAdd(type, listener, options);
        };
      }

      window.__wechatCopiedHtml = '';
    });

    await page.waitForTimeout(500);
    await page.click('.nice-btn-wechat');

    await page.waitForFunction(() => {
      return typeof window.__wechatCopiedHtml === 'string' && window.__wechatCopiedHtml.length > 0;
    }, { timeout: 10000 });

    const result = await page.evaluate(() => window.__wechatCopiedHtml);
    if (!result || typeof result !== 'string') {
      throw new Error('未获取到导出 HTML');
    }

    return result;
  } finally {
    await browser.close();
  }
}

async function main() {
  let args;
  try {
    args = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(err.message || String(err));
    printUsage();
    process.exit(1);
  }
  const {
    inputArg,
    outputArg,
    configArg,
    styleFileArg,
    codeTheme,
    disableStyle,
    mirrorRootArg,
    stripTitle,
    help,
  } = args;

  if (help || !inputArg) {
    printUsage();
    process.exit(help ? 0 : 1);
  }

  let loadedConfig;
  try {
    loadedConfig = loadConfig({ cwd: process.cwd(), configArg });
  } catch (err) {
    console.error(err.message || String(err));
    process.exit(1);
  }
  const { config, configPath } = loadedConfig;
  const configBaseDir = configPath ? path.dirname(configPath) : process.cwd();

  if (config.styleFile !== undefined && typeof config.styleFile !== 'string') {
    console.error('配置项 styleFile 必须是字符串');
    process.exit(1);
  }
  if (config.mirrorRoot !== undefined && typeof config.mirrorRoot !== 'string') {
    console.error('配置项 mirrorRoot 必须是字符串');
    process.exit(1);
  }

  const inputPath = path.resolve(process.cwd(), inputArg);
  if (!fs.existsSync(inputPath)) {
    console.error(`输入文件不存在: ${inputPath}`);
    process.exit(1);
  }

  let markdown = fs.readFileSync(inputPath, 'utf8');

  // 剥离 YAML front matter，提取 description 写入 HTML 注释
  let frontMatterDescription = '';
  markdown = markdown.replace(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/, (_, body) => {
    const m = body.match(/^description:\s*(.+)$/m);
    if (m) frontMatterDescription = m[1].trim();
    return '';
  });

  if (stripTitle) {
    markdown = markdown.replace(/^#[^\n]*\n?/, '');
  }

  // 预处理：将 + 列表符号转为 -（部分渲染器不支持 + 作为列表标记）
  markdown = markdown.replace(/^(\s*)\+ /gm, '$1- ');

  // 预处理 Obsidian 图片语法：![[filename]] → ![](data:image/...;base64,...)
  // 搜索范围：沿目录树向上找 .obsidian 文件夹，作为 vault 根目录
  function findVaultRoot(startDir) {
    let dir = startDir;
    while (true) {
      if (fs.existsSync(path.join(dir, '.obsidian'))) return dir;
      const parent = path.dirname(dir);
      if (parent === dir) return startDir; // 找不到就用输入文件目录
      dir = parent;
    }
  }

  function imageToBase64(imgPath) {
    if (!fs.existsSync(imgPath)) return null;
    const data = fs.readFileSync(imgPath);
    const ext = path.extname(imgPath).toLowerCase().replace('.', '');
    const mime = ext === 'jpg' ? 'jpeg' : ext;
    return `data:image/${mime};base64,${data.toString('base64')}`;
  }

  function resolveObsidianImage(name, vaultRoot, inputDir) {
    // 1. 同级目录
    const local = path.join(inputDir, name);
    if (fs.existsSync(local)) return local;
    // 2. 在 vault 里递归搜索
    function findInDir(dir) {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.name.startsWith('.')) continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          const found = findInDir(full);
          if (found) return found;
        } else if (entry.name === name) {
          return full;
        }
      }
      return null;
    }
    return findInDir(vaultRoot);
  }

  const vaultRoot = findVaultRoot(path.dirname(inputPath));
  const inputDir = path.dirname(inputPath);
  markdown = markdown.replace(/!\[\[([^\]]+)\]\]/g, (match, filename) => {
    const imgPath = resolveObsidianImage(filename.trim(), vaultRoot, inputDir);
    if (!imgPath) {
      console.warn(`[warn] 找不到图片: ${filename}`);
      return match;
    }
    console.log(`[图片] ${filename} → ${imgPath}`);
    return `![](${encodeURI(imgPath)})`;
  });
  const printStdout = outputArg === '-';
  const outputPath = printStdout
    ? null
    : path.resolve(process.cwd(), outputArg || defaultOutputPath(inputPath));

  const cliMirrorRoot = mirrorRootArg !== undefined
    ? resolvePathFromBase(mirrorRootArg, process.cwd())
    : undefined;
  const configMirrorRoot = config.mirrorRoot !== undefined
    ? resolvePathFromBase(config.mirrorRoot, configBaseDir)
    : undefined;
  const resolvedMirrorRoot = firstDefined(cliMirrorRoot, configMirrorRoot, DEFAULT_MIRROR_ROOT);

  let effectiveDisableStyle = firstDefined(disableStyle, config.disableStyle, false);
  if (styleFileArg !== undefined) {
    effectiveDisableStyle = false;
  }
  if (typeof effectiveDisableStyle !== 'boolean') {
    console.error('配置项 disableStyle 必须是布尔值');
    process.exit(1);
  }

  const effectiveCodeTheme = firstDefined(codeTheme, config.codeTheme, DEFAULT_CODE_THEME);
  if (effectiveCodeTheme !== undefined && typeof effectiveCodeTheme !== 'string') {
    console.error('配置项 codeTheme 必须是字符串');
    process.exit(1);
  }

  let customStyle = '';
  let stylePath = null;
  if (!effectiveDisableStyle) {
    const cliStyleFile = styleFileArg !== undefined
      ? resolvePathFromBase(styleFileArg, process.cwd())
      : undefined;
    const configStyleFile = config.styleFile !== undefined
      ? resolvePathFromBase(config.styleFile, configBaseDir)
      : undefined;
    const resolvedStyle = firstDefined(cliStyleFile, configStyleFile, DEFAULT_STYLE_FILE);
    if (!fs.existsSync(resolvedStyle)) {
      console.error(`样式文件不存在: ${resolvedStyle}`);
      process.exit(1);
    }
    stylePath = resolvedStyle;
    customStyle = fs.readFileSync(resolvedStyle, 'utf8');
  }

  if (!fs.existsSync(path.join(resolvedMirrorRoot, 'editor', 'index.html'))) {
    console.error(`未找到镜像目录: ${resolvedMirrorRoot}`);
    process.exit(1);
  }

  let server;
  try {
    server = await startStaticServer(resolvedMirrorRoot);
    const addr = server.address();
    const editorUrl = `http://127.0.0.1:${addr.port}/editor/`;

    const html = await exportWechatHtml({
      markdown,
      editorUrl,
      customStyle,
      codeTheme: effectiveCodeTheme,
    });
    const finalHtml = frontMatterDescription
      ? `<!-- description: ${frontMatterDescription} -->\n${html}`
      : html;
    if (printStdout) {
      process.stdout.write(finalHtml);
    } else {
      fs.writeFileSync(outputPath, finalHtml, 'utf8');
      console.log(`导出完成: ${outputPath}`);
      console.log(`长度: ${html.length} 字符`);
      if (configPath) {
        console.log(`配置文件: ${configPath}`);
      }
      console.log(`镜像目录: ${resolvedMirrorRoot}`);
      if (stylePath) {
        console.log(`排版主题: 自定义 (${stylePath})`);
      } else {
        console.log('排版主题: 默认（未注入自定义）');
      }
      if (effectiveCodeTheme) {
        console.log(`代码主题: ${effectiveCodeTheme}`);
      }
    }
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  }
}

main().catch((err) => {
  console.error('导出失败:', err && err.stack ? err.stack : String(err));
  process.exit(1);
});
