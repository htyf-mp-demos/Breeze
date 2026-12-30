/** Flutter 更新接口使用的版本与 HTYF 的资源包版本各自独立。 */
export const sourceVersion = '3.1.5';
export const seenKey = 'app:changelogSeenVersion';
const repo = '/repos/breeze-project-org/Breeze';
const github = 'https://api.github.com' + repo;
const mirrors = ['v4.', '', 'v6.', 'cdn.'].map(
  prefix => 'https://' + prefix + 'gh-proxy.org/' + github,
);
export const projectUrl = 'https://github.com/breeze-project-org/Breeze';

export type Contributor = {
  login: string;
  avatar_url: string;
  html_url: string;
  contributions: number;
};
export type Release = {
  tag_name: string;
  published_at: string;
  html_url: string;
  body: string;
  prerelease: boolean;
  draft: boolean;
  assets: { name: string; size: number; browser_download_url: string }[];
};

/** 仅对公开仓库元数据使用原版镜像。HTML 错误页和异常 JSON 均需回退。 */
async function request<T>(
  urls: string[],
  parse: (data: unknown) => T,
  signal: AbortSignal,
  contributors = false,
) {
  let failure: unknown;
  for (const url of urls) {
    if (signal.aborted) break;
    const controller = new AbortController(),
      cancel = () => controller.abort();
    signal.addEventListener('abort', cancel);
    const timer = setTimeout(cancel, 12000);
    try {
      const response = await fetch(url, {
        headers: contributors
          ? { 'User-Agent': 'Breeze', Accept: 'application/vnd.github+json' }
          : { Accept: 'application/vnd.github.v3+json' },
        signal: controller.signal,
      });
      if (!response.ok) throw Error('HTTP ' + response.status);
      return parse(await response.json());
    } catch (error) {
      failure = error;
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', cancel);
    }
  }
  throw failure ?? Error('aborted');
}

/** 按源端顺序取前 20 位贡献者。 */
export function contributors(signal: AbortSignal) {
  return request(
    [...mirrors, github].map(base => base + '/contributors?per_page=20'),
    data => {
      if (
        !Array.isArray(data) ||
        data.some(
          x =>
            typeof x?.login !== 'string' ||
            typeof x.avatar_url !== 'string' ||
            typeof x.html_url !== 'string' ||
            !Number.isFinite(x.contributions),
        )
      )
        throw Error('Invalid contributors');
      return data as Contributor[];
    },
    signal,
    true,
  );
}

/** 页码从 1 开始，满 20 项时继续加载。 */
export function releases(page: number, signal: AbortSignal) {
  return request(
    ['https://api.windy-78.site/github' + repo, github].map(
      base => base + '/releases?page=' + page + '&per_page=20',
    ),
    data => {
      if (
        !Array.isArray(data) ||
        data.some(
          x =>
            typeof x?.tag_name !== 'string' ||
            typeof x.html_url !== 'string' ||
            typeof x.body !== 'string' ||
            !Number.isFinite(Date.parse(x.published_at)) ||
            !Array.isArray(x.assets) ||
            x.assets.some(
              (a: Release['assets'][number]) =>
                typeof a?.name !== 'string' ||
                typeof a.browser_download_url !== 'string' ||
                !Number.isFinite(a.size),
            ),
        )
      )
        throw Error('Invalid releases');
      return data as Release[];
    },
    signal,
  );
}

/** 仅显示上游发行提示，宿主包版本由 HTYF 配置管理。 */
export function latestTag(signal: AbortSignal) {
  return request(
    ['https://api.windy-78.site/breeze', github + '/releases/latest'],
    data => {
      const tag = (data as { tag_name?: string })?.tag_name;
      if (typeof tag !== 'string' || !/^v?\d+\.\d+\.\d+/.test(tag))
        throw Error('Invalid tag');
      const current = sourceVersion.split('.').map(Number);
      const parts = tag
        .replace(/^v/, '')
        .split('.')
        .map(x => parseInt(x, 10));
      const index = current.findIndex((value, i) => value !== parts[i]);
      return index >= 0 && parts[index] > current[index] ? tag : '';
    },
    signal,
  );
}

/** 与 CalmTheme 的预设、纯黑与自定义主色共用一套配色规则。 */
import {tokens,defaultSeed} from './themeColor';
export const calm = (dark: boolean,seed=defaultSeed,black=true) =>
  dark
    ? {
        ...tokens(seed,dark,black),
        text: '#F1F5F9',
        secondary: '#A5B4CB',
        hint: '#6E7F99',

        danger: '#FB7185',
        border: '#ffffff14',
      }
    : {
        ...tokens(seed,dark,black),
        text: '#1E293B',
        secondary: '#52627A',
        hint: '#8C9BB0',

        danger: '#E11D48',
        border: '#0f172a0f',
      };
