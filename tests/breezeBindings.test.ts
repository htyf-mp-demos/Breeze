import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { BREEZE_XML } from '../src/plugin/breezeXmlRuntime';
import { BREEZE_REGEX } from '../src/plugin/breezeRegexRuntime';
import { openPluginRuntime } from '../src/plugin/openPluginRuntime';
import type { RuntimeSandbox } from '../src/plugin/pluginRuntime';
import { PluginCache } from '../src/plugin/cacheRoutes';

// Use the unmodified script bodies from Rust so source fixture changes are visible.
function casesOf(name: string) {
  const src = readFileSync(
    resolve(
      process.env.BREEZE_SOURCE || '.',
      'rust/rquickjs_playground/src/tests/' + name + '.rs',
    ),
    'utf8',
  );
  return Array.from(src.matchAll(/r#"([\s\S]*?)"#/g), m => m[1]).filter(x =>
    x.includes('Breeze'),
  );
}
function evaluate(program: string) {
  return vm.runInNewContext(program, {}, { timeout: 3000 });
}
test('原版 BreezeRegex 全部 JavaScript 夹具', async () => {
  const fixtures = casesOf('regex');
  assert.equal(fixtures.length, 6);
  const [first, ...rest] = fixtures.map(f => evaluate(BREEZE_REGEX + f));
  const result = JSON.parse(first);
  assert.deepEqual(result.captureNames, [null, 'title', 'num']);
  assert.equal(result.flags, 'iu');
  assert.equal(result.captureLen, 3);
  assert.equal(result.firstText, '三体-001');
  assert.ok(result.jsNative && result.quickMatch && result.sliceMatches);
  assert.equal(result.allCount, 2);
  assert.deepEqual(result.capNamed, { title: '三体', num: '001' });
  assert.deepEqual(result.capGroups, ['三体-001', '三体', '001']);
  assert.equal(result.capsAtText, '流浪地球-002');
  assert.equal(result.replaced, 'prefix 📚 [三体#001] 和 流浪地球-002 suffix');
  assert.equal(result.replacedAll, 'prefix 📚 三体(1) 和 流浪地球(2) suffix');
  assert.deepEqual(result.splitOut, ['a', 'b', 'c\nd']);
  assert.equal(result.escaped, 'a\\+b\\(c\\)\\?\\[d\\]');
  assert.equal(result.pattern, result.reToStr);
  assert.deepEqual(rest.slice(0, 4), [true, true, true, true]);
  assert.deepEqual(JSON.parse(await rest[4]), { k: 'a', v: '42', jsOk: true });
});
test('原版 BreezeXml 全部 JavaScript 夹具', async () => {
  const fixtures = casesOf('xml');
  assert.equal(fixtures.length, 6);
  const [navigation, namespace, ...rest] = fixtures.map(f =>
    evaluate(BREEZE_XML + f),
  );
  const nav = JSON.parse(navigation);
  assert.deepEqual(nav, {
    rootTag: 'library',
    summary: '101:三体@sci-fi|102:Dune@sci-fi|201:The Hobbit & More@fantasy',
    docKids: ['comment', 'pi', 'element'],
    firstId: '101',
    secondId: '102',
    prevId: '101',
    secondIndex: 1,
    siblingCount: 1,
    featuredText: 'The Hobbit & More',
    pathCount: 1,
    pathText: 'Dune',
    absText: '三体',
    closestSection: 'sci-fi',
    sameRef: true,
    nodeCountOk: true,
    inputLenOk: true,
    posOk: true,
  });
  const ns = JSON.parse(namespace);
  assert.equal(ns.titleText, 'Hello World !');
  assert.equal(ns.titleOwnText, 'Hello  !');
  assert.equal(ns.creatorText, 'Alice');
  assert.equal(ns.creatorPrefix, 'dc');
  assert.equal(ns.creatorNs, 'http://purl.org/dc/elements/1.1/');
  assert.equal(ns.defaultNs, 'http://www.w3.org/2005/Atom');
  assert.equal(ns.linkHref, '/c/1');
  assert.equal(ns.noteInner, 'inner<![CDATA[</b>]]>end');
  assert.equal(
    ns.noteOuter,
    '<note data-x="a>b">inner<![CDATA[</b>]]>end</note>',
  );
  assert.equal(ns.emptyInner, '');
  assert.equal(ns.hasRel, true);
  assert.deepEqual(ns.attrNames, ['rel', 'href']);
  assert.equal(
    ns.escaped,
    '&lt;a href=&quot;x&quot;&gt;&apos;&amp;&apos;&lt;/a&gt;',
  );
  assert.equal(ns.unescaped, '<a href="x">\'&\'</a> A B &unknown;');
  assert.ok(ns.nsCount >= 2);
  assert.deepEqual(rest.slice(0, 3), [true, true, true]);
  assert.deepEqual(JSON.parse(await rest[3]), { id: '1', text: '三体' });
});
test('XML 原始片段、UTF-8 字节范围、命名空间属性和文档身份', () => {
  const xml =
    '<r xmlns:c="urn:c">📚\n<c:x xml:id="id" c:type="comic">A&amp;B</c:x></r>';
  const doc = evaluate(
    BREEZE_XML + 'BreezeXml.parse(' + JSON.stringify(xml) + ')',
  );
  const node = doc.getElementById('id');
  assert.equal(node.attr('type', 'urn:c'), 'comic');
  assert.equal(node.text, 'A&B');
  assert.equal(node.parentNode, doc.root);
  assert.equal(node.prevSiblingNode.rawText, '📚\n');
  assert.equal(node.position.row, 2);
  assert.equal(node.position.col, 1);
  assert.equal(
    Buffer.from(xml)
      .subarray(node.position.byteStart, node.position.byteEnd)
      .toString(),
    node.outerXml,
  );
  assert.equal(
    node.equals(evaluate(BREEZE_XML + 'BreezeXml.parseRoot("<x/>")')),
    false,
  );
});
test('XML 拒绝异常结构、超量节点与外部声明，显式允许时解析本地文本实体', () => {
  const xml = evaluate(BREEZE_XML + 'BreezeXml');
  for (const bad of [
    '<r a="1" a="2"/>',
    '<p:a/>',
    '<x/><y/>',
    '<x>&missing;</x>',
    '<r>&#0;</r>',
    '<r>',
  ])
    assert.throws(() => xml.parse(bad), /XML parse error/);
  assert.throws(
    () => xml.parse('<r><a/></r>', { nodesLimit: 2 }),
    /node limit/,
  );
  assert.throws(
    () =>
      xml.parse('<!DOCTYPE root SYSTEM "https://example.test/x"><root/>', {
        allowDtd: true,
      }),
    /external/,
  );
  assert.equal(
    xml.parseRoot('<!DOCTYPE root [<!ENTITY a "local">]><root>&a;</root>', {
      allowDtd: true,
    }).text,
    'local',
  );
});
test('正则零宽、重复命名捕获、回调、首尾边界和选项', () => {
  const regex = evaluate(BREEZE_REGEX + 'BreezeRegex');
  assert.deepEqual([...regex.split('', '📚a')], ['', '📚', 'a', '']);
  assert.equal(regex.compile('a+', 'U').find('aaa').text, 'a');
  assert.equal(regex.compile('a # comment\n b', 'x').isMatch('ab'), true);
  assert.equal(regex.compile('^A$', 'miR').find('a\r\nb').text, 'a');
  assert.equal(regex.compile('(a)').replacen('aaa', 2, '$1!'), 'a!a!a');
  assert.equal(regex.replaceAll('(?P<n>\\d+)', '01 02', '$n$$'), '01$ 02$');
  assert.throws(() => regex.compile('(?P<x>a)(?P<x>b)'), /compile error/);
  assert.throws(() => regex.compile('x').findAt('abc', 5), /out of bounds/);
  const caps = regex.captures('(?<a>猫)(猫)(z)?', '📚猫猫');
  assert.equal(caps.spans[2].start, 3);
  assert.equal(caps.spans[3], undefined);
  assert.equal(caps.groups[0], '猫猫');
});
test('通过生产入口初始化、异步调用、销毁，无宿主全局污染', async () => {
  const contexts = new Map<string, vm.Context>();
  const sandbox: RuntimeSandbox = {
    createContext(id) {
      contexts.set(id, vm.createContext({}));
      return true;
    },
    disposeContext(id) {
      contexts.delete(id);
    },
    registerHostCallback(id, cb) {
      contexts.get(id)!.__nativeCall = cb;
    },
    evalCode(id, code, filename) {
      return vm.runInContext(code, contexts.get(id)!, { filename });
    },
    executePendingJobs() {
      return false;
    },
  };
  const runtime = await openPluginRuntime({
    sandbox,
    pluginId: 'binding-test',
    bundle:
      'module.exports={init(){this.feed=BreezeXml.parseRoot("<feed><entry>三体-01</entry></feed>");},async run(){return BreezeRegex.captures("(?P<title>[^-]+)-(?P<n>[0-9]+)",this.feed.childText("entry")).named;}}',
    storage: { getString: () => undefined, set: () => {} },
    cache: new PluginCache(),
  });
  try {
    assert.deepEqual(await runtime.call('run', []), { title: '三体', n: '01' });
    assert.equal('BreezeXml' in globalThis, false);
  } finally {
    runtime.dispose();
  }
  assert.equal(contexts.size, 0);
});
