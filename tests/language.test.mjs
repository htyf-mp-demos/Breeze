import test from 'node:test';
import assert from 'node:assert/strict';
import {languagePreference,saveLanguage,resolveLanguage} from '../src/settings/language.ts';
test('跟随系统、显式选择、重建与异常偏好',()=>{
 let data;
 const storage=()=>({getString:()=>data,set:(_,value)=>{data=value}});
 assert.equal(languagePreference(storage()),'system');
 assert.equal(resolveLanguage(storage(),'en_US'),'en_US');
 saveLanguage(storage(),'zh_CN');assert.equal(resolveLanguage(storage(),'en_US'),'zh_CN');
 saveLanguage(storage(),'en_US');assert.equal(resolveLanguage(storage(),'zh_CN'),'en_US');
 saveLanguage(storage(),'system');assert.equal(resolveLanguage(storage(),'zh_CN'),'zh_CN');
 data='invalid';assert.equal(resolveLanguage(storage(),'en_US'),'en_US');
});
