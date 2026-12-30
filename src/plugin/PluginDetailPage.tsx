import {useCalm} from '../ui/useCalm';
import React, { useEffect, useState } from 'react';
import { Text } from '../ui/AppText';
import { ActivityIndicator, Image, Linking, Pressable, ScrollView, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Notes } from '../ui/Notes';
import { detailOwner, loadPluginDetail } from './pluginDetail';
import { webLink } from './cloudCatalog';

function Picture({
  url,
  author,
  color,
}: {
  url: string;
  author?: boolean;
  color: string;
}) {
  const [failed, setFailed] = useState('');
  const size = author ? 40 : 76;
  return (
    <View
      style={{
        width: size,
        height: size,
        backgroundColor: color + '17',
        borderRadius: author ? 20 : 18,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {url && url !== failed && (webLink(url) || /^data:image\//i.test(url)) ? (
        <Image
          source={{ uri: url }}
          style={{ width: size, height: size }}
          onError={() => setFailed(url)}
        />
      ) : (
        <Svg width={size / 2} height={size / 2} viewBox="0 0 24 24">
          <Path
            d={
              author
                ? 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0'
                : 'M4 4h6a3 3 0 1 1 6 0h4v6a3 3 0 1 0 0 6v4h-6a3 3 0 1 0-6 0H4v-6a3 3 0 1 0 0-6z'
            }
            fill="none"
            stroke={color}
            strokeLinejoin="round"
            strokeWidth={1.8}
          />
        </Svg>
      )}
    </View>
  );
}
type Props = {
  id: string;
  owner: string;
  name: string;
  version: string;
  dark: boolean;
  english: boolean;
  header: (action?: {
    label: string;
    icon: React.ReactNode;
    onPress: () => void;
  }) => React.ReactNode;
};
export function PluginDetailPage({
  id,
  owner,
  name,
  version,
  dark,
  english,
  header,
}: Props) {
  const c = useCalm(dark),
    t = (zh: string, en: string) => (english ? en : zh);
  const [detail, setDetail] = useState<Awaited<
    ReturnType<typeof loadPluginDetail>
  > | null>(null);
  const [error, setError] = useState(''),
    [linkError, setLinkError] = useState(''),
    [attempt, retry] = useState(0);
  useEffect(() => {
    let alive = true;
    const plugin = detailOwner(owner);
    setError('');
    setDetail(null);
    setLinkError('');
    if (!plugin) {
      setError(english ? 'Plugin session expired' : '插件会话已失效');
      return;
    }
    void loadPluginDetail(plugin, id).then(
      value => {
        if (alive) setDetail(value);
      },
      cause => {
        if (alive)
          setError(cause instanceof Error ? cause.message : String(cause));
      },
    );
    return () => {
      alive = false;
    };
  }, [owner, id, attempt, english]);
  const open = async (url: string) => {
    setLinkError('');
    try {
      if (!webLink(url)) throw Error();
      await Linking.openURL(url);
    } catch {
      setLinkError(t('无法打开链接', 'Cannot open link') + ' ' + url);
    }
  };
  const action = detail?.home
    ? {
        label: t('主页', 'Homepage'),
        onPress: () => void open(detail.home),
        icon: (
          <Svg width={22} height={22} viewBox="0 0 24 24">
            <Path
              d="M2 12 12 3l10 9M5 10v11h5v-6h4v6h5V10"
              fill="none"
              stroke={c.text}
              strokeWidth={1.8}
              strokeLinejoin="round"
            />
          </Svg>
        ),
      }
    : undefined;
  const card = {
    backgroundColor: c.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border,
    padding: 14,
    gap: 12,
  };
  const row = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
  };
  const badge = (label: string, accent = false) => (
    <Text
      numberOfLines={1}
      style={{
        alignSelf: 'flex-start',
        maxWidth: '100%',
        fontSize: 12,
        fontWeight: '600',
        color: accent ? c.accent : c.secondary,
        backgroundColor: accent ? c.accent + '1A' : c.bg,
        borderRadius: 8,
        paddingVertical: 4,
        paddingHorizontal: 8,
      }}
    >
      {label}
    </Text>
  );
  return (
    <>
      {header(action)}
      {!detail ? (
        <View
          style={{
            flex: 1,
            padding: 16,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
          }}
        >
          {error ? (
            <>
              <Text style={{ fontWeight: '600', color: c.text }}>
                {t('加载失败', 'Loading failed')}
              </Text>
              <Text accessibilityRole="alert" style={{ color: c.danger }}>
                {error}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => retry(n => n + 1)}
                style={{ padding: 12 }}
              >
                <Text style={{ color: c.accent }}>{t('重试', 'Retry')}</Text>
              </Pressable>
            </>
          ) : (
            <>
              <ActivityIndicator color={c.accent} />
              <Text style={{ color: c.secondary }}>
                {t('加载中…', 'Loading…')}
              </Text>
            </>
          )}
        </View>
      ) : (
        <ScrollView
          style={{ flex: 1, width: '100%', maxWidth: 840, alignSelf: 'center' }}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 8,
            paddingBottom: 28,
            gap: 12,
          }}
        >
          <View style={card}>
            <View style={row}>
              <Picture url={detail.icon} color={c.accent} />
              <View style={{ flex: 1, gap: 8 }}>
                <Text
                  numberOfLines={2}
                  style={{
                    fontSize: 19,
                    lineHeight: 25,
                    fontWeight: '600',
                    color: c.text,
                  }}
                >
                  {name}
                </Text>
                <View style={{ ...row, flexWrap: 'wrap', gap: 6 }}>
                  {!!version && badge(version, true)}
                  {!!detail.source && badge(detail.source)}
                </View>
              </View>
            </View>
            <View
              style={{
                ...row,
                borderTopWidth: 1,
                borderColor: c.border,
                paddingTop: 12,
              }}
            >
              <Text style={{ color: c.secondary }}>UUID</Text>
              <Text
                selectable
                style={{
                  flex: 1,
                  textAlign: 'right',
                  fontSize: 13,
                  color: c.text,
                }}
              >
                {id}
              </Text>
            </View>
          </View>
          {!!(detail.creator || detail.bio) && (
            <View style={{ ...card, ...row, alignItems: 'flex-start' }}>
              <Picture url={detail.avatar} author color={c.hint} />
              <View style={{ flex: 1, gap: 6 }}>
                <View style={row}>
                  <Text
                    numberOfLines={2}
                    style={{
                      flex: 1,
                      color: c.text,
                      fontSize: 16,
                      fontWeight: '600',
                    }}
                  >
                    {detail.creator || t('作者', 'Author')}
                  </Text>
                  {badge(t('作者', 'Author'))}
                </View>
                {!!detail.bio && (
                  <Text
                    style={{ color: c.secondary, fontSize: 14, lineHeight: 21 }}
                  >
                    {detail.bio}
                  </Text>
                )}
              </View>
            </View>
          )}
          {!!detail.description && (
            <View style={card}>
              {badge(t('简介', 'Description'), true)}
              <View>
                <Notes body={detail.description} c={c} launch={open} />
              </View>
            </View>
          )}
          {action && (
            <Pressable
              accessibilityRole="button"
              onPress={action.onPress}
              style={{
                ...row,
                justifyContent: 'center',
                marginTop: 4,
                backgroundColor: c.surface,
                padding: 13,
                borderRadius: 12,
              }}
            >
              {action.icon}
              <Text style={{ fontWeight: '600', color: c.text }}>
                {action.label}
              </Text>
            </Pressable>
          )}
          {!!linkError && (
            <Text accessibilityRole="alert" style={{ color: c.danger }}>
              {linkError}
            </Text>
          )}
        </ScrollView>
      )}
    </>
  );
}
