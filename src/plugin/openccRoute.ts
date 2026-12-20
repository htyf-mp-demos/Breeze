import {Converter} from '../../vendor/opencc/full';
import type {BridgeRoute} from './bridgeTasks';

// 对应 Breeze 使用的 ferrous-opencc 内置配置，包括启用的日文转换。
const directions: Readonly<Record<string, readonly [string, string]>> = {
  's2t.json': ['cn', 't'], 't2s.json': ['t', 'cn'],
  's2tw.json': ['cn', 'tw'], 'tw2s.json': ['tw', 'cn'],
  's2hk.json': ['cn', 'hk'], 'hk2s.json': ['hk', 'cn'],
  's2twp.json': ['cn', 'twp'], 'tw2sp.json': ['twp', 'cn'],
  't2tw.json': ['t', 'tw'], 'tw2t.json': ['tw', 't'],
  't2hk.json': ['t', 'hk'], 'hk2t.json': ['hk', 't'],
  'jp2t.json': ['jp', 't'], 't2jp.json': ['t', 'jp'],
};
const converters = new Map<string, (text: string) => string>();

/** 与源端一样按配置缓存只读转换器；非法配置显式报错。 */
export const openccRoute: BridgeRoute = args => {
  const arg = args[0];
  if (!arg || typeof arg !== 'object' || Array.isArray(arg)) throw new Error('opencc argument must be an object');
  const {text, config} = arg as {text?: unknown; config?: unknown};
  if (typeof text !== 'string') throw new Error('opencc argument missing text');
  if (typeof config !== 'string') throw new Error('opencc argument missing config');
  if (!Object.prototype.hasOwnProperty.call(directions, config)) throw new Error(`unsupported opencc conversion config: ${config}`);
  let convert = converters.get(config);
  if (!convert) {
    const [from, to] = directions[config];
    convert = Converter({from, to});
    converters.set(config, convert);
  }
  return convert(text);
};
