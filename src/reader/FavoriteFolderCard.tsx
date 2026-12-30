import React from 'react';
import { Text } from '../ui/AppText';
import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

/** 文件夹与漫画卡片使用相同列宽，封面下方保留不透明信息条。 */
export function FavoriteFolderCard({
  cover,
  count,
  name,
  width,
  detailed,
  selectionMode,
  selected,
  onPress,
  onLongPress,
  dark = false,
}: {
  cover?: React.ReactNode;
  count?: number;
  dark?: boolean;
  name: string;
  width: number;
  detailed: boolean;
  selectionMode: boolean;
  selected: boolean;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const icon = (size: number) => (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M10 4H2C.9 4 0 4.9 0 6v12c0 1.1.9 2 2 2h20c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2H12l-2-2z"
        fill={dark ? '#68b5ff' : '#2b8cee'}
        opacity={0.72}
      />
    </Svg>
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={name}
      accessibilityState={{ selected: selectionMode && selected }}
      onPress={onPress}
      onLongPress={onLongPress}
      style={{
        width,
        maxWidth: detailed ? 720 : undefined,
        alignSelf: 'center',
        height: detailed ? 64 : width / 0.75,
        borderRadius: 8,
        overflow: 'hidden',
        backgroundColor: dark ? '#1b202e' : 'white',
        borderWidth: selected && selectionMode ? 2 : 0,
        borderColor: '#2b8cee',
        flexDirection: detailed ? 'row' : 'column',
        alignItems: 'center',
        justifyContent: detailed ? 'flex-start' : 'center',
      }}
    >
      <View
        style={{
          flex: detailed ? undefined : 1,
          width: detailed ? 42 : '100%',
          height: detailed ? 56 : undefined,
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          backgroundColor: dark ? '#232b3e' : '#edf3fa',
        }}
      >
        {cover ?? icon(detailed ? 26 : width * 0.34)}
        {!!cover && !detailed && (
          <View
            style={{
              position: 'absolute',
              left: 6,
              top: 6,
              width: 22,
              height: 22,
              borderRadius: 7,
              backgroundColor: '#ffffffeb',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {icon(15)}
          </View>
        )}
      </View>
      <View
        style={{
          flex: detailed ? 1 : undefined,
          alignSelf: detailed ? 'center' : 'stretch',
          alignItems: 'flex-start',
          paddingHorizontal: 7,
          paddingTop: 5,
          paddingBottom: 6,
          gap: 3,
        }}
      >
        <Text
          numberOfLines={detailed || width < 80 ? 1 : 2}
          style={{
            fontSize: detailed ? 16 : 13,
            fontWeight: '600',
            color: dark ? '#f1f5f9' : '#1e293b',
          }}
        >
          {name}
        </Text>
        {count !== undefined && (
          <Text
            numberOfLines={1}
            style={{
              fontSize: 11,
              paddingHorizontal: 5,
              borderRadius: 6,
              overflow: 'hidden',
              backgroundColor: dark ? '#232b3e' : '#edf3fa',
              color: dark ? '#a5b4cb' : '#52627a',
            }}
          >
            {count} 本
          </Text>
        )}
      </View>
      {selectionMode ? (
        <Text
          style={{
            position: 'absolute',
            top: 6,
            right: 6,
            width: 26,
            height: 26,
            lineHeight: 26,
            textAlign: 'center',
            backgroundColor: selected ? '#2b8cee' : 'white',
            color: selected ? 'white' : '#2b8cee',
            borderRadius: 13,
            overflow: 'hidden',
          }}
        >
          {selected ? '✓' : '○'}
        </Text>
      ) : (
        detailed && (
          <Text style={{ fontSize: 20, paddingRight: 12, color: '#2b8cee' }}>
            ›
          </Text>
        )
      )}
    </Pressable>
  );
}
