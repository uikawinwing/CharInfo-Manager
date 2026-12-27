import path from 'node:path';
import { pathToFileURL } from 'node:url';

const project = path.resolve(import.meta.dirname, '..');
const toolchain = path.resolve(project, '../../Toolchain');
process.env.TAVERN_PROJECT_ROOT = project;
process.chdir(toolchain);
const { default: factories } = await import(pathToFileURL(path.join(toolchain, 'webpack.config.ts')).href);

// A source commit, independent of the runtime release. Only change this when the assets change.
const assetRevision = 'b3fbbef28ad5732a6bb4a36a25b41b6a48a9918e';
export default (env, argv) => {
  const runtime = path.join(project, 'src/char_info_viewer_runtime/index.ts');
  const config = factories.map(make => make(env, argv)).find(entry => path.resolve(entry.entry) === runtime);
  if (!config) throw new Error('CharInfo runtime entry not found');
  const assets = config.module.rules.find(rule => rule.oneOf?.some(candidate => candidate.type === 'asset/inline'));
  if (!assets) throw new Error('Toolchain asset rules not found');
  // DX Lab uses its own config and keeps the original inline imports for offline use.
  assets.oneOf.unshift({
    test: /\.(?:woff2|webp)$/i,
    include: path.join(project, 'src/char_info_viewer/components'),
    resourceQuery: /^\?url$/,
    type: 'asset/resource',
    generator: {
      emit: false,
      filename: '[path][name][ext]',
      publicPath: `https://testingcf.jsdelivr.net/gh/uikawinwing/CharInfo-Manager@${assetRevision}/`,
    },
  });
  return config;
};
