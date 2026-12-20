import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BREEZE_STORAGE_ID, createBreezeStorage} from '../src/storage/storageFactory.ts';
import {createPluginConfigRoutes} from '../src/plugin/configRoutes.ts';

test('重建实例时使用相同的专属命名空间并恢复插件配置', () => {
  const namespaces = new Map();
  const factory = ({id}) => {
    if (!namespaces.has(id)) namespaces.set(id, new Map());
    const store = namespaces.get(id);
    return {getString: key => store.get(key), set: (key, value) => store.set(key, value)};
  };
  const first = createPluginConfigRoutes(createBreezeStorage(factory), 'p');
  first.get('save_plugin_config')(['token', '"value"'], new AbortController().signal);
  const second = createPluginConfigRoutes(createBreezeStorage(factory), 'p');
  const result = JSON.parse(second.get('load_plugin_config')(['token', 'null'], new AbortController().signal));
  assert.equal(result.value, 'value');
  assert.equal(namespaces.size, 1);
  assert.ok(namespaces.has(BREEZE_STORAGE_ID));
  assert.notEqual(BREEZE_STORAGE_ID, '');
});
