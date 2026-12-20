import type {ComicPluginRuntime} from './unifiedComicPlugin';

function map(value: unknown): Record<string, unknown> { return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}; }
function text(value: unknown): string { return value == null ? '' : String(value); }

export interface LoginField {
  key: string; kind: string; label: string; required: boolean; placeholder: string; help: string;
  captchaFetchFnPath: string; captchaRefreshText: string;
  sliderCreateFnPath: string; sliderVerifyFnPath: string; sliderRefreshText: string;
}
export interface LoginBundle {title: string; submitFnPath: string; submitLabel: string; fields: LoginField[]; values: Record<string, string>}

/** 读取源登录表单协议；保留验证码和滑块参数供界面处理。 */
export async function getLoginBundle(plugin: ComicPluginRuntime): Promise<LoginBundle> {
  const response = map(await plugin.call('getLoginBundle', [{extern: {}}]));
  const scheme = map(response.scheme), data = map(response.data), action = map(scheme.action);
  const submitFnPath = text(action.fnPath ?? scheme.submitFnPath ?? scheme.fnPath).trim();
  const fields = (Array.isArray(scheme.fields) ? scheme.fields : []).flatMap((value: unknown): LoginField[] => {
    const field = map(value), key = text(field.key).trim();
    if (!key) return [];
    const captcha = map(field.captcha), slider = map(field.slider);
    return [{key, kind: text(field.kind).trim() || 'text', label: text(field.label).trim() || key, required: field.required === true,
      placeholder: text(field.placeholder), help: text(field.help), captchaFetchFnPath: text(captcha.fetchFnPath).trim(), captchaRefreshText: text(captcha.refreshText),
      sliderCreateFnPath: text(slider.createFnPath).trim(), sliderVerifyFnPath: text(slider.verifyFnPath).trim(), sliderRefreshText: text(slider.refreshText)}];
  });
  if (!fields.length || !submitFnPath) throw new Error('登录配置缺少字段或提交方法');
  const initial = {...data, ...map(data.values)}, values: Record<string, string> = {};
  for (const field of fields) if (!(field.kind === 'slider-captcha' && field.sliderCreateFnPath && field.sliderVerifyFnPath)) values[field.key] = text(initial[field.key]);
  return {title: text(scheme.title).trim(), submitFnPath, submitLabel: text(action.submitText ?? action.label ?? scheme.submitText).trim(), fields, values};
}

/** 新旧插件分别读取 values 与顶层字段；滑块 pass 应由调用方先取得。 */
export async function submitLogin(plugin: ComicPluginRuntime, bundle: LoginBundle, values: Record<string, string>): Promise<string> {
  for (const field of bundle.fields) if (field.required && !(values[field.key] ?? '').trim()) throw new Error(`${field.label}不能为空`);
  const result = map(await plugin.call(bundle.submitFnPath, [{...values, values: {...values}, extern: {}}]));
  return text(result.message).trim() || text(map(result.data).message).trim() || '登录成功';
}

/** 返回验证码 Base64；调用方必须在刷新后清除旧输入并处理无效图片。 */
export async function fetchLoginCaptcha(plugin: ComicPluginRuntime, field: LoginField): Promise<string> {
  if (field.kind !== 'captcha-image' || !field.captchaFetchFnPath) throw new Error('验证码获取方法不可用');
  const result = map(await plugin.call(field.captchaFetchFnPath, [{extern: {}}]));
  const image = text(result.imageBase64 ?? result.image).replace(/\s/g, '');
  if (!image) throw new Error('验证码图片为空');
  return image;
}
