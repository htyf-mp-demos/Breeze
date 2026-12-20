import {chapterPickerListHeight} from '../src/reader/chapterPickerRows';
test('目录列表高度扣除标题、操作栏与把手，尺寸未知时等待测量',()=>{expect(chapterPickerListHeight(800,48,64)).toBeCloseTo(420);expect(chapterPickerListHeight(0,48,64)).toBeUndefined();expect(chapterPickerListHeight(200,100,100)).toBe(0);});
