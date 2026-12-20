import { useEffect, useRef } from 'react';
import type {
  FlatList,
  GestureResponderEvent,
  View as NativeView,
} from 'react-native';
import type { ComponentRef } from 'react';
type View = ComponentRef<typeof NativeView>;

/** 每次从手势开始时的快照重算，回拖撤销越过区间，已选起点代表取消选择。 */
export function shelfRange(
  ids: string[],
  initial: Set<string>,
  anchor: number,
  end: number,
) {
  const next = new Set(initial),
    remove = initial.has(ids[anchor]);
  for (let i = Math.min(anchor, end); i <= Math.max(anchor, end); i++)
    if (remove) next.delete(ids[i]);
    else next.add(ids[i]);
  return next;
}
type Point = { x: number; y: number };
type Box = Point & { width: number; height: number };
const inside = (p: Point, b: Box) =>
  p.x >= b.x && p.x < b.x + b.width && p.y >= b.y && p.y < b.y + b.height;
/** 源端 56/88 点边缘热区。速度单位为每 16ms 的逻辑点位移。 */
export function shelfDragStep(y: number, height: number) {
  if (height < 150) return 0;
  return Math.max(
    -18,
    Math.min(
      18,
      (y < 56 ? y - 56 : y > height - 88 ? y - height + 88 : 0) * 0.23,
    ),
  );
}
/** 在窗口坐标中命中虚拟列表的已挂载卡片。只接管横拖或勾选区纵拖，保留其余滚动。 */
export function useShelfDrag<T>(
  enabled: boolean,
  ids: string[],
  selected: Set<string>,
  change: (ids: Set<string>) => void,
) {
  const list = useRef<FlatList<T>>(null),
    host = useRef<View>(null);
  // 选中状态变化会重绘各卡片。稳定 ref 避免 React 先解绑再绑定，导致拖动中丢失已测矩形。
  const refs = useRef(new Map<number, (v: View | null) => void>());
  function card(index: number) {
    let attach = refs.current.get(index);
    if (!attach) {
      attach = view => {
        if (view) cards.current.set(index, view);
        else {
          cards.current.delete(index);
          bounds.current.delete(index);
          refs.current.delete(index);
        }
      };
      refs.current.set(index, attach);
    }
    return attach;
  }
  const cards = useRef(new Map<number, View>()),
    bounds = useRef(new Map<number, Box>());
  const viewport = useRef<Box>({ x: 0, y: 0, width: 0, height: 0 }),
    offset = useRef(0);
  const drag = useRef<{
    start: Point;
    point: Point;
    anchor: number;
    last: number;
    initial: Set<string>;
    scroll: number;
    vertical: boolean;
    pointer: number;
  } | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  function reset() {
    if (timer.current !== null) clearInterval(timer.current);
    timer.current = null;
    drag.current = null;
    bounds.current.clear();
  }
  const identity = JSON.stringify(ids);
  useEffect(() => reset, [enabled, identity]);
  const point = (e: GestureResponderEvent) => ({
    x: e.nativeEvent.pageX,
    y: e.nativeEvent.pageY,
  });
  function measure() {
    const current = drag.current;
    if (!current) return;
    host.current?.measureInWindow((x, y, width, height) => {
      if (current === drag.current) viewport.current = { x, y, width, height };
    });
    cards.current.forEach((view, i) =>
      view.measureInWindow((x, y, width, height) => {
        if (
          current !== drag.current ||
          cards.current.get(i) !== view ||
          !width ||
          !height
        )
          return;
        bounds.current.set(i, { x, y, width, height });
        if (
          current.anchor < 0 &&
          inside(current.start, { x, y, width, height })
        ) {
          current.anchor = i;
          current.vertical =
            current.start.x >= x + width - 48 && current.start.y < y + 48;
        }
      }),
    );
  }
  function extend() {
    const d = drag.current,
      v = viewport.current;
    if (!d || d.anchor < 0) return;
    const step = shelfDragStep(d.point.y - v.y, v.height);
    if (step) {
      list.current?.scrollToOffset({
        offset: Math.max(0, offset.current + step),
        animated: false,
      });
      measure();
    }
    const p = {
      x: d.point.x,
      y: Math.max(v.y + 1, Math.min(d.point.y, v.y + v.height - 1)),
    };
    const end =
      Array.from(bounds.current).find(([, b]) => inside(p, b))?.[0] ??
      (d.last < 0 ? d.anchor : d.last);
    if (end !== d.last) {
      d.last = end;
      change(shelfRange(ids, d.initial, d.anchor, end));
    }
  }
  const handlers = enabled
    ? {
        onStartShouldSetResponderCapture: (e: GestureResponderEvent) => {
          if (e.nativeEvent.touches.length !== 1) {
            reset();
            return false;
          }
          drag.current = {
            start: point(e),
            point: point(e),
            last: -1,
            anchor: -1,
            scroll: offset.current,
            initial: selected,
            vertical: false,
            pointer: e.nativeEvent.identifier,
          };
          measure();
          return false;
        },
        onMoveShouldSetResponderCapture: (e: GestureResponderEvent) => {
          const d = drag.current;
          if (!d || d.anchor < 0 || d.pointer !== e.nativeEvent.identifier)
            return false;
          const p = point(e),
            dx = Math.abs(p.x - d.start.x),
            dy = Math.abs(p.y - d.start.y);
          if (Math.max(dx, dy) < 8) return false;
          if (
            (dy > dx && !d.vertical) ||
            Math.abs(offset.current - d.scroll) > 8
          ) {
            reset();
            return false;
          }
          d.point = p;
          return true;
        },
        onResponderGrant: () => {
          extend();
          timer.current = setInterval(extend, 16);
        },
        onResponderMove: (e: GestureResponderEvent) => {
          if (drag.current) {
            drag.current.point = point(e);
            extend();
          }
        },
        onResponderRelease: reset,
        onResponderTerminate: reset,
        onResponderTerminationRequest: () => false,
      }
    : {};
  return {
    list,
    host,
    handlers,
    card,
    scroll: (y: number) => {
      offset.current = y;
    },
  };
}
