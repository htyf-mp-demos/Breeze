module.exports = {
  getInfo() { return {uuid: 'breeze-toast-fixture-96', name: '图源提示测试96', version: '1.0.0'}; },
  getSettingsBundle() { return {scheme: {sections: []}, data: {values: {}}}; },
  getCapabilitiesBundle() { return {scheme: {actions: [{label: '显示测试提示', fnPath: 'showTestToast'}]}, data: {}}; },
  async showTestToast() { await bridge.call('flutter.showToast', JSON.stringify({title: '图源通知', message: '桥接提示已显示', level: 'success', seconds: 4})); return {message: '操作完成'}; }
};
