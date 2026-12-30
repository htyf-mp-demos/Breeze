import {useCalm} from './useCalm';
import messages from './infoMessages.json';
import React from 'react';
import { Text } from './AppText';
import { Image, Pressable, ScrollView, View, type ImageSourcePropType } from 'react-native';
import Svg, { Path } from 'react-native-svg';

const icons = {
  download: 'M5 20h14v-2H5zm7-17v9l3-3 1.4 1.4L12 15.8 7.6 10.4 9 9l2 2V3z',
  sync: 'M12 4a8 8 0 0 1 7.5 5H22l-3.5 3.5L15 9h2.3A6 6 0 0 0 6 8H3.8A8 8 0 0 1 12 4zm-6.5 8L9 15.5H6.7A6 6 0 0 0 18 16h2.2A8 8 0 0 1 4.5 15H2z',
  follow:
    'M12 22a2 2 0 0 0 2-2h-4a2 2 0 0 0 2 2zm6-6v-5a6 6 0 0 0-5-5.9V4a1 1 0 1 0-2 0v1.1A6 6 0 0 0 6 11v5l-2 2v1h16v-1z',
  bookmark: 'M6 3h12v18l-6-4-6 4zm2 2v12.3l4-2.7 4 2.7V5z',
  settings:
    'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm8.2 4c0-.4 0-.8-.1-1.2l1.7-1.3-1.7-3-2 .8a8 8 0 0 0-2-1.2l-.3-2.1h-3.5L12 6a8 8 0 0 0-2 1.2l-2-.8-1.7 3L8 10.8a8 8 0 0 0 0 2.4l-1.7 1.3 1.7 3 2-.8a8 8 0 0 0 2 1.2l.3 2.1h3.5l.3-2.1a8 8 0 0 0 2-1.2l2 .8 1.7-3-1.7-1.3c.1-.4.1-.8.1-1.2z',
  history:
    'M13 3a9 9 0 1 1-8 13l1.8-1a7 7 0 1 0-.5-5H9l-4 4-4-4h3.2A9 9 0 0 1 13 3zm-1 4h2v5l3 2-1 1.5-4-2.5z',
  info: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 2a8 8 0 1 1 0 16 8 8 0 0 1 0-16zm-1 3h2v2h-2zm0 4h2v6h-2z',
  chevron: 'M9 6 7.6 7.4 12.2 12l-4.6 4.6L9 18l6-6z',
};
type IconName = keyof typeof icons;
function Icon({
  name,
  color = '#49454f',
  size = 24,
}: {
  name: IconName;
  color?: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={icons[name]} fill={color} />
    </Svg>
  );
}


type Actions = {
  onDownloads: () => void;
  onSync: () => void;
  onFollows: () => void;
  onBookmarks: () => void;
  onSettings: () => void;
  onChangelog: () => void;
  onAbout: () => void;
};
type Row = [string, IconName, () => void, number?];

/** 对应 Flutter SettingsWidget，订阅和追更共用徽标，书签按偏好隐藏。 */
export function MorePage({
  icon,
  onDownloads,
  onSync,
  onFollows,
  onBookmarks,
  onSettings,
  onChangelog,
  onAbout,
  followUpdateCount = 0,
  showBookmarks = true,
  dark = false,
  hasUpdate = false,
  locale = 'zh_CN',
}: Actions & {
  icon: ImageSourcePropType;
  dark?: boolean;
  followUpdateCount?: number;
  showBookmarks?: boolean;
  hasUpdate?: boolean;
  locale?: keyof typeof messages;
}) {
  const c = useCalm(dark),
    t = messages[locale],
    m = t.more;
  const common: Row[] = [
    [m.downloadTasks, 'download', onDownloads],
    [m.sync, 'sync', onSync],
    [m.comicFollow, 'follow', onFollows, followUpdateCount],
  ];
  if (showBookmarks) common.push([t.bookmark, 'bookmark', onBookmarks]);
  common.push([t.settings, 'settings', onSettings]);
  function group(title: string, rows: Row[]) {
    return (
      <View style={{ paddingTop: 18 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingHorizontal: 4,
            marginBottom: 8,
          }}
        >
          <View
            style={{
              width: 4,
              height: 17,
              borderRadius: 2,
              backgroundColor: c.accent,
            }}
          />
          <Text
            accessibilityRole="header"
            style={{ fontWeight: '600', color: c.text, fontSize: 16 }}
          >
            {title}
          </Text>
        </View>
        <View
          style={{
            borderRadius: 18,
            overflow: 'hidden',
            backgroundColor: c.surface,
            elevation: 2,
          }}
        >
          {rows.map(([label, name, press, count = 0], index) => (
            <Pressable
              key={name}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityHint={
                name === 'follow' && count > 0
                  ? locale === 'zh_CN'
                    ? count + ' 部漫画有未读更新'
                    : count + ' unread updates'
                  : undefined
              }
              onPress={press}
              style={({ pressed }) => ({
                minHeight: 60,
                paddingHorizontal: 14,
                paddingVertical: 15,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 11,
                backgroundColor: pressed ? c.accent + '12' : c.surface,
              })}
            >
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 11,
                  backgroundColor: c.accent + (dark ? '29' : '1C'),
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon name={name} size={20} color={c.accent} />
              </View>
              <Text
                style={{
                  flex: 1,
                  fontSize: 16,
                  fontWeight: '500',
                  color: c.text,
                }}
              >
                {label}
              </Text>
              {count > 0 && (
                <Text
                  style={{
                    color: c.danger,
                    backgroundColor: c.danger + '18',
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: 12,
                    fontSize: 12,
                    fontWeight: '600',
                  }}
                >
                  {count >= 99 ? '99+' : m.newBadge}
                </Text>
              )}
              <Icon name="chevron" size={20} color={c.hint} />
              {index > 0 && (
                <View
                  style={{
                    position: 'absolute',
                    top: 0,
                    left: 12,
                    right: 12,
                    height: 1,
                    backgroundColor: c.border,
                  }}
                />
              )}
            </Pressable>
          ))}
        </View>
      </View>
    );
  }
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.bg }}
      contentContainerStyle={{ alignItems: 'center', paddingBottom: 24 }}
    >
      <View
        style={{
          width: '100%',
          maxWidth: 768,
          paddingTop: 20,
          paddingHorizontal: 16,
        }}
      >
        <View style={{ alignItems: 'center', paddingBottom: 20 }}>
          <View
            style={{
              borderRadius: 24,
              shadowColor: '#101828',
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.1,
              elevation: 3,
              backgroundColor: c.surface,
            }}
          >
            <Image
              source={icon}
              style={{ width: 76, height: 76, borderRadius: 24 }}
            />
          </View>
          <Text
            style={{
              fontSize: 20,
              lineHeight: 24,
              fontWeight: '700',
              color: c.text,
              marginTop: 12,
            }}
          >
            Breeze
          </Text>
        </View>
        {group(m.common, common)}
        {group(m.others, [
          [m.changelog, 'history', onChangelog, hasUpdate ? 1 : 0],
          [t.about.title, 'info', onAbout],
        ])}
      </View>
    </ScrollView>
  );
}
