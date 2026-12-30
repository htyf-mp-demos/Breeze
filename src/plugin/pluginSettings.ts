import { createPluginConfigRoutes, type StringStorage } from './configRoutes';
import type { ComicPluginRuntime } from './unifiedComicPlugin';
import { parseWebLogin, type WebLoginConfig } from './webLogin';
const map = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
const text = (value: unknown) => (value == null ? '' : String(value));
export interface PluginSettingOption {
  label: string;
  value: unknown;
}
export interface PluginSettingField {
  key: string;
  kind: string;
  label: string;
  fnPath: string;
  persist: boolean;
  options: PluginSettingOption[];
}
export interface PluginSettingSection {
  title: string;
  fields: PluginSettingField[];
}
export interface PluginSettingAction {
  label: string;
  fnPath: string;
}
export interface PluginAccount {
  canShowUserInfo: boolean;
  loginSupported: boolean;
  loginTitle: string;
  loginSubtitle: string;
}
export interface PluginUserInfo {
  title: string;
  avatarUrl: string;
  avatarPath: string;
  lines: string[];
}
export async function loadPluginUserInfo(
  plugin: ComicPluginRuntime,
): Promise<PluginUserInfo> {
  const response = map(
    await plugin.call('getUserInfoBundle', [{ extern: {} }]),
  );
  const data = map(response.data),
    avatar = map(data.avatar);
  return {
    title: text(data.title).trim(),
    avatarUrl: text(avatar.url).trim(),
    avatarPath: text(avatar.path).trim(),
    lines: (Array.isArray(data.lines) ? data.lines : [])
      .map((value: unknown) => text(value).trim())
      .filter(Boolean)
      .slice(0, 3),
  };
}
async function accountOf(
  plugin: ComicPluginRuntime,
  data: Record<string, unknown>,
): Promise<PluginAccount> {
  let loginSupported = data.canLogin === true;
  if (!Object.prototype.hasOwnProperty.call(data, 'canLogin')) {
    try {
      await plugin.call('getLoginBundle', [{ extern: {} }]);
      loginSupported = true;
    } catch {
      loginSupported = false;
    }
  }
  return {
    loginSupported,
    canShowUserInfo: data.canShowUserInfo === true,
    loginTitle: text(data.loginTitle).trim(),
    loginSubtitle: text(data.loginSubtitle).trim(),
  };
}
export interface PluginSettings {
  account?: PluginAccount;
  canShowDetail?: boolean;
  sections: PluginSettingSection[];
  values: Record<string, unknown>;
  actions: PluginSettingAction[];
}
export function requiresPluginWebLogin(result: unknown): boolean {
  const root = map(result),
    merged = { ...root, ...map(root.data) },
    action = map(merged.action),
    payload = map(action.payload);
  return (
    !!text(merged.openUrl ?? payload.url).trim() &&
    !!text(merged.setCookieFnPath).trim()
  );
}
/** 与源设置页使用相同的 sections、values 与 capabilities envelope。 */
export async function loadPluginSettings(
  plugin: ComicPluginRuntime,
): Promise<PluginSettings> {
  const response = map(
    await plugin.call('getSettingsBundle', [{ extern: {} }]),
  );
  const scheme = map(response.scheme),
    data = map(response.data);
  const sections = (Array.isArray(scheme.sections) ? scheme.sections : []).map(
    (raw: unknown) => {
      const s = map(raw);
      return {
        title: text(s.title),
        fields: (Array.isArray(s.fields) ? s.fields : []).map(
          (input: unknown) => {
            const f = map(input),
              key = text(f.key);
            return {
              key,
              kind: text(f.kind) || 'text',
              label: text(f.label) || key,
              fnPath: text(f.fnPath).trim(),
              persist: f.persist !== false,
              options: (Array.isArray(f.options) ? f.options : []).map(
                (o: unknown) => {
                  if (o && typeof o === 'object' && !Array.isArray(o)) {
                    const v = map(o);
                    return { label: text(v.label ?? v.value), value: v.value };
                  }
                  return { label: text(o), value: o };
                },
              ),
            };
          },
        ),
      };
    },
  );
  const account = await accountOf(plugin, data);
  let actions: PluginSettingAction[] = [];
  try {
    const response = map(
      await plugin.call('getCapabilitiesBundle', [{ extern: {} }]),
    );
    const a = map(response.scheme).actions;
    actions = (Array.isArray(a) ? a : [])
      .map((v: unknown) => {
        const item = map(v);
        return {
          label: text(item.title ?? item.label ?? item.fnPath),
          fnPath: text(item.fnPath).trim(),
        };
      })
      .filter(
        (v: PluginSettingAction) =>
          !!v.fnPath && v.fnPath !== 'dumpRuntimeInfo',
      );
  } catch {
    /* 源端允许没有 capabilities。 */
  }
  return {
    sections,
    values: map(data.values),
    actions,
    account,
    ...(data.canShowDetail === true ? { canShowDetail: true } : {}),
  };
}
/** 先执行图源回调，成功后按 persist 写入与图源桥接共用的配置。 */
export async function commitPluginSetting(
  plugin: ComicPluginRuntime,
  storage: StringStorage,
  pluginId: string,
  field: PluginSettingField,
  value: unknown,
  onWebLogin?: (config: WebLoginConfig) => void,
): Promise<unknown> {
  let result: unknown;
  if (field.fnPath) {
    result = await plugin.call(field.fnPath, [
      { key: field.key, value, extern: {} },
    ]);
    if (requiresPluginWebLogin(result)) {
      const config = parseWebLogin(result);
      if (!config || !onWebLogin) throw new Error('网页登录配置无效或不可用');
      onWebLogin(config);
    }
  }
  if (field.persist && field.key) {
    const save = createPluginConfigRoutes(storage, pluginId).get(
      'save_plugin_config',
    )!;
    await save(
      [field.key, JSON.stringify(value)],
      new AbortController().signal,
    );
  }
  return result;
}
export function multiChoiceValues(value: unknown): string[] {
  if (Array.isArray(value))
    return value
      .map(text)
      .map(v => v.trim())
      .filter(Boolean);
  if (value && typeof value === 'object')
    return Object.entries(value)
      .filter(([, v]) => v === true)
      .map(([key]) => key.trim())
      .filter(Boolean);
  return [];
}
