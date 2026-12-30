import { useCalm } from '../ui/useCalm';
import React from 'react';
import { Text } from '../ui/AppText';
import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

/** BookshelfEmptyView 的刷新按钮和下拉手势调用同一数据源。 */
export function ShelfEmpty({
  dark,
  onRefresh,
}: {
  dark: boolean;
  onRefresh?: () => void;
}) {
  const {text:color,surface}=useCalm(dark);
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 16,
        paddingVertical: 22,
      }}
    >
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: 22,
          backgroundColor: surface,
          alignItems: 'center',
          justifyContent: 'center',
          elevation: 1,
          shadowColor: '#0f172a',
          shadowOpacity: 0.08,
          shadowRadius: 5,
        }}
      >
        <Svg width={21} height={21} viewBox="0 0 24 24">
          <Path
            fill="none"
            stroke={dark ? '#6e7f99' : '#8694aa'}
            strokeWidth={2}
            strokeLinejoin="round"
            d="M3 18V6Q3 5 4 5H10L12 7H20Q21 7 21 9M3 19L6 11H22L19 19Z"
          />
        </Svg>
      </View>
      <Text style={{ color, marginTop: 10, fontSize: 16, fontWeight: '600' }}>
        啥都没有
      </Text>
      {onRefresh && (
        <Pressable
          accessibilityLabel="刷新"
          accessibilityRole="button"
          onPress={onRefresh}
          style={{
            marginTop: 12,
            minHeight: 44,
            paddingHorizontal: 16,
            borderRadius: 22,
            backgroundColor: surface,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ color }}>⟳ 刷新</Text>
        </Pressable>
      )}
    </View>
  );
}
