module.exports = {
  getInfo() { return {uuid: 'breeze-opencc-fixture-102', name: '繁简转换测试102', version: '1.0.0'}; },
  getSettingsBundle() { return {scheme: {sections: []}, data: {values: {}}}; },
  getCapabilitiesBundle() { return {scheme: {actions: [{label: '执行繁简转换', fnPath: 'convert'}]}, data: {}}; },
  async convert() {
    const text = await bridge.call('opencc.convert', {text: '繁體中文與臺灣軟體', config: 't2s.json'});
    return {message: `转换结果：${text}`};
  }
};
