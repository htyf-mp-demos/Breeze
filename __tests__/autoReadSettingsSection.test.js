import React from 'react';
import TestRenderer,{act} from 'react-test-renderer';
import {AutoReadSettingsSection} from '../src/reader/AutoReadSettingsSection';
import {defaultAutoReadSettings} from '../src/reader/autoReadSettings';
jest.mock('../src/reader/ReaderControls',()=>({ReaderSettingSwitch:props=>require('react').createElement('SettingSwitch',props)}));
jest.mock('react-native',()=>{const React=require('react'),c=name=>({children,...props})=>React.createElement(name,props,children);return {View:c('View'),Text:c('Text')};});
jest.mock('@react-native-community/slider',()=>{const React=require('react');return {__esModule:true,default:props=>React.createElement('Slider',props)};});
global.IS_REACT_ACT_ENVIRONMENT=true;
test('自动阅读关闭时仅显示开关，开启后能配置两种模式且变更写入对应字段',async()=>{
 const onChange=jest.fn();let tree;const settings={...defaultAutoReadSettings};
 await act(async()=>{tree=TestRenderer.create(<AutoReadSettingsSection settings={settings} onChange={onChange}/>);});
 expect(tree.root.findAllByType('Slider')).toHaveLength(0);
 await act(async()=>tree.root.findByType('SettingSwitch').props.onChange(true));expect(onChange).toHaveBeenCalledWith({enabled:true});
 await act(async()=>tree.update(<AutoReadSettingsSection settings={{...settings,enabled:true}} onChange={onChange}/>));
 const sliders=tree.root.findAllByType('Slider');expect(sliders.map(x=>x.props.accessibilityLabel)).toEqual(['条漫滚动距离','条漫滚动间隔','单页式滚动间隔']);
 await act(async()=>{sliders[0].props.onValueChange(55);sliders[1].props.onValueChange(2200);sliders[2].props.onValueChange(5000);});
 expect(onChange).toHaveBeenCalledWith({distancePercent:55});expect(onChange).toHaveBeenCalledWith({columnMs:2200});expect(onChange).toHaveBeenCalledWith({pageMs:5000});
 await act(async()=>tree.unmount());
});
