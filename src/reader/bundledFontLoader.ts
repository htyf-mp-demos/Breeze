type FontSource = string | number | {uri: string};
type FontLoaderPorts = {
  cacheDirectory: () => string;
  resolveAssetUri: (source: number | {uri: string}) => string;
  mkdir: (path: string) => Promise<void>;
  writeBase64: (path: string, data: string) => Promise<void>;
  loadFont: (family: string, uri: string) => Promise<void>;
};

/** Re.Pack 将字体内嵌为 data URI；Expo Android 的下载器仅接收 URL/本地文件。 */
export function createBundledFontLoader(ports: FontLoaderPorts) {
  const pending = new Map<string, Promise<void>>();
  return function loadBundledFont(family: string, source: FontSource): Promise<void> {
    const existing = pending.get(family);
    if (existing) return existing;
    const loading = (async () => {
      const uri = typeof source === 'string' ? source : ports.resolveAssetUri(source);
      if (!uri?.startsWith('data:')) {
        if (!uri) throw new Error('字体资源地址为空');
        await ports.loadFont(family, uri);
        return;
      }
      const match = /^data:[^;,]+;base64,([A-Za-z0-9+/]+={0,2})$/.exec(uri);
      if (!match || match[1].length % 4 !== 0) throw new Error('字体内嵌资源格式无效');
      if (!/^[A-Za-z0-9_-]+$/.test(family)) throw new Error('字体名称格式无效');
      const cache = ports.cacheDirectory().replace(/\/+$/, '');
      if (!cache) throw new Error('字体缓存目录不可用');
      const directory = `${cache}/breeze-fonts`;
      const path = `${directory}/${family}.ttf`;
      await ports.mkdir(directory);
      // 每次运行重新写入，避免更新后读到旧字体或系统清理后的空缓存。
      await ports.writeBase64(path, match[1]);
      await ports.loadFont(family, `file://${path}`);
    })();
    pending.set(family, loading);
    // 保留成功结果以合并多组件加载；失败可重试，交由 UI 回退系统字体。
    void loading.catch(() => { if (pending.get(family) === loading) pending.delete(family); });
    return loading;
  };
}
