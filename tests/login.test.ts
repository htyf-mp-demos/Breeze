import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fetchLoginCaptcha, getLoginBundle, submitLogin} from '../src/plugin/login';
import {UnifiedComicPlugin} from '../src/plugin/unifiedComicPlugin';

test('登录配置、验证码和提交使用源协议，提交兼容新旧插件', async () => {
  const calls: Array<{path: string; args: any}> = [];
  const plugin = new UnifiedComicPlugin('id', {async call(path, args) {
    calls.push({path, args:args[0]});
    if (path === 'getLoginBundle') return {scheme:{title:'登录',action:{fnPath:'auth.login',submitText:'进入'},fields:[{key:'account',required:true},{key:'captcha',kind:'captcha-image',captcha:{fetchFnPath:'auth.captcha'}},{key:'pass',kind:'slider-captcha',slider:{createFnPath:'create',verifyFnPath:'verify'}}]},data:{account:'old',values:{account:'new'}}};
    if (path === 'auth.captcha') return {imageBase64:' aGVs\nbG8= '};
    return {data:{message:'欢迎'}};
  }});
  const bundle = await getLoginBundle(plugin);
  assert.equal(bundle.submitFnPath,'auth.login');
  assert.deepEqual(bundle.values,{account:'new',captcha:''});
  assert.equal(await fetchLoginCaptcha(plugin,bundle.fields[1]),'aGVsbG8=');
  await assert.rejects(submitLogin(plugin,bundle,{account:'  '}),/不能为空/);
  assert.equal(await submitLogin(plugin,bundle,{account:' user ',captcha:'123',pass:'ok'}),'欢迎');
  assert.deepEqual(calls.at(-1)?.args,{account:' user ',captcha:'123',pass:'ok',values:{account:' user ',captcha:'123',pass:'ok'},extern:{}});
});

test('配置缺失和空验证码明确失败', async () => {
  await assert.rejects(getLoginBundle({call:async()=>({scheme:{fields:[]}})}),/缺少/);
  const plugin = {call:async()=>({image:''})};
  await assert.rejects(fetchLoginCaptcha(plugin,{key:'c',kind:'captcha-image',label:'c',required:false,placeholder:'',help:'',captchaFetchFnPath:'captcha',captchaRefreshText:'',sliderCreateFnPath:'',sliderVerifyFnPath:'',sliderRefreshText:''}),/为空/);
});
