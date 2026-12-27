// npm run build:editor [-- <output-directory>]
// The website is a separate entry. Never run Tavern's updater or its CDN externalizer here.
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const output = path.resolve(process.argv[2] ?? path.join(root, '../CloudFlare-ImgBed/frontend-dist/editor'));
const require = createRequire(path.resolve(root, '../../Toolchain/package.json'));
const webpack = require('webpack');
const { VueLoaderPlugin } = require('vue-loader');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const MiniCssExtractPlugin = require('mini-css-extract-plugin');

process.env.TAVERN_PROJECT_ROOT = root;
const { default: factories } = await import('../../../Toolchain/webpack.config.ts');
// Use the shared HTML loaders, including extracted Vue styles, TypeScript paths and Sass.
const config = factories
  .map(make => make({}, { mode: 'production' }))
  .find(candidate => candidate.entry === path.join(root, 'src/char_info_dx_lab/index.ts'));
if (!config) throw new Error('找不到共享工具链的 HTML 构建配置。');
config.entry = path.join(root, 'src/char_info_profile_editor/web/main.ts');
config.mode = 'production';
config.devtool = false;
config.externals = undefined;
config.optimization.splitChunks = false;
config.output = {
  path: output,
  filename: 'editor.js',
  assetModuleFilename: 'assets/[name][ext]',
  asyncChunks: false,
  publicPath: './',
};
// Keep font binaries and character-specific artwork out of the mobile JS download.
const loaders = config.module.rules.find(rule => rule.oneOf).oneOf;
loaders.unshift({
  test: /\.(woff2|webp|png)$/i,
  resourceQuery: /url/,
  type: 'asset/resource',
});
// The game also supports a third-party display font. On the site, use the fallback
// stack so opening a character doesn't make a request to an unrelated font host.
const siteFonts = {
  postcssPlugin: 'editor-local-fonts',
  AtRule: {
    import(rule) {
      if (rule.params.includes('fontsapi.zeoseven.com/')) rule.remove();
    },
  },
};
for (const rule of loaders) {
  if (!Array.isArray(rule.use)) continue;
  rule.use = rule.use.map(loader =>
    loader === 'postcss-loader' ? { loader, options: { postcssOptions: { plugins: [siteFonts] } } } : loader,
  );
}
config.plugins = [
  new VueLoaderPlugin(),
  new webpack.DefinePlugin({
    __CHARINFO_WEB_EDITOR__: true,
    __VUE_OPTIONS_API__: false,
    __VUE_PROD_DEVTOOLS__: false,
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false,
  }),
  new webpack.ProvidePlugin({ z: ['zod', 'z'], _: 'lodash', $: 'jquery' }),
  new MiniCssExtractPlugin({ filename: 'editor.css' }),
  new HtmlWebpackPlugin({
    hash: true,
    templateContent: `<!doctype html>
<html lang="zh-CN" data-site-page-title="角色档案编辑器">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,interactive-widget=resizes-content">
  <meta name="referrer" content="no-referrer">
  <title>角色档案编辑器</title>
  <link rel="icon" href="/static/media/logo.png">
  <link rel="license" href="./licenses.txt">
  <style>
    *,*::before,*::after{box-sizing:border-box}
    html,body,#app{width:100%;height:100%;margin:0;padding:0;overflow:hidden}
    body{background:#191b20;color:#f4f4f5;font:16px/1.5 system-ui,sans-serif}
    input,select,button,textarea{font:inherit}
  </style>
  <script type="module" src="/site.js"></script>
</head>
<body><div id="app"><noscript>请启用 JavaScript 后打开角色档案编辑器。</noscript></div></body>
</html>`,
  }),
];

const stats = await new Promise((resolve, reject) => {
  webpack(config, (error, result) => {
    if (error) reject(error);
    else if (result.hasErrors()) reject(new Error(result.toString({ all: false, errors: true })));
    else resolve(result);
  });
});

const notices = new Map([
  ['CharInfo-Manager', path.join(root, 'LICENSE')],
  ['Noto Sans SC', path.join(root, 'src/char_info_viewer/components/normalFonts/NotoSansSC-OFL.txt')],
  ['Noto Serif SC', path.join(root, 'src/char_info_viewer/components/normalFonts/NotoSerifSC-OFL.txt')],
]);
const packages = new Map();
function collectPackages(module) {
  if (module.modules) for (const child of module.modules) collectPackages(child);
  const info = module.resourceResolveData;
  const pkg = info?.descriptionFileData;
  if (pkg?.name && info.descriptionFileRoot.includes('node_modules')) packages.set(pkg.name, info.descriptionFileRoot);
}
for (const module of stats.compilation.modules) collectPackages(module);
for (const [name, directory] of [...packages].sort()) {
  const license = (await readdir(directory)).find(file => /^licen[cs]e(?:\.(?:md|txt))?$/i.test(file));
  if (license) notices.set(name, path.join(directory, license));
}
const entries = await Promise.all([...notices].map(async ([name, file]) => `=== ${name} ===\n${await readFile(file, 'utf8')}`));
await writeFile(path.join(output, 'licenses.txt'), entries.join('\n\n'));
console.info(stats.toString({ all: false, assets: true, warnings: true, errors: true }));
console.info(`角色档案编辑器已构建到 ${output}`);
