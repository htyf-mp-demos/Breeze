import {test} from 'node:test';
import assert from 'node:assert/strict';
import {loginCookieHeader,matchesLoginHost,matchesLoginRedirect,parseWebLogin} from '../src/plugin/webLogin';

test('解析图源网页登录配置，拒绝无效地址与不完整协议',()=>{
 const config=parseWebLogin({data:{action:{payload:{url:'https://login.example.com/start',title:'登录'}},redirectWatchUrl:'https://login.example.com/done?ok=1',setCookieFnPath:'setCookie',ignoreCookieNames:['SESSION','other'],cookiePollIntervalMs:600}})!;
 assert.equal(config.openUrl,'https://login.example.com/start');assert.equal(config.setCookieFnPath,'setCookie');assert.equal(config.title,'登录');assert.equal(config.intervalMs,600);assert.deepEqual(config.ignoreNames,['cf_clearance','session','other']);
 assert.equal(parseWebLogin({openUrl:'file:///tmp/abc',setCookieFnPath:'save'}),null);assert.equal(parseWebLogin({openUrl:'https://x.test'}),null);
});
test('仅目标域名与路径及指定查询匹配时触发同步',()=>{
 assert.equal(matchesLoginHost('sub.example.com','.example.com'),true);assert.equal(matchesLoginHost('example.com.attacker.test','example.com'),false);
 assert.equal(matchesLoginRedirect('https://sub.example.com/done?x=1','https://example.com/done'),true);
 assert.equal(matchesLoginRedirect('https://example.com/done?x=1','https://example.com/done?x=1'),true);
 assert.equal(matchesLoginRedirect('https://example.com/done?x=2','https://example.com/done?x=1'),false);
 assert.equal(matchesLoginRedirect('https://evil-example.com/done','https://example.com/done'),false);
});
test('过滤无关域和忽略项，重复名称沿用源端最后值',()=>{
 const header=loginCookieHeader([{name:'session',value:'old',domain:'.example.com'},{name:'cf_clearance',value:'x',domain:'.example.com'},{name:'session',value:'new',domain:'login.example.com'},{name:'evil',value:'x',domain:'attacker.test'},{name:'empty-domain',value:'ok'}],'https://login.example.com/done',['cf_clearance']);
 assert.equal(header,'session=new; empty-domain=ok');
});
