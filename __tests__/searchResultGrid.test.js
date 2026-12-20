import {searchResultGrid} from '../src/plugin/searchResultGrid';

test('搜索网格按原版边距、间距和设备尺寸计算',()=>{
 expect(searchResultGrid(390,390,844)).toEqual({columns:3,cardWidth:340/3});
 expect(searchResultGrid(160,160,700)).toEqual({columns:1,cardWidth:140});
 expect(searchResultGrid(768,768,1024)).toEqual({columns:4,cardWidth:703/4});
 expect(searchResultGrid(844,390,844)).toEqual({columns:5,cardWidth:764/5});
});
