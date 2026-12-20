import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseDiscoverWeb} from '../src/plugin/discoverWeb';

test('首页网页入口只接受 HTTP(S)，保留标题和链接',()=>{
 assert.deepEqual(parseDiscoverWeb({title:' 帮助 ',url:' https://example.org/help?q=1 '}),{title:'帮助',url:'https://example.org/help?q=1'});
 assert.deepEqual(parseDiscoverWeb({url:'http://127.0.0.1:8123/page'}),{title:'网页',url:'http://127.0.0.1:8123/page'});
 for(const url of ['', 'javascript:alert(1)', 'file:///tmp/a', 'https://', 'not a url'])assert.equal(parseDiscoverWeb({url}),null);
});
