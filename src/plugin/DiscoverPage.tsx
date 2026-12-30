import {useCalm} from '../ui/useCalm';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Text } from '../ui/AppText';
import { Image, Pressable, RefreshControl, ScrollView, Switch, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { discoverFunctions, type DiscoverFunction } from './discoverFunctions';

type Plugin = {
  id: string;
  name: string;
  enabled: boolean;
  bundle?: string;
  version?: string;
  inspectionKey?: string;
};
type Inspect = (
  bundle: string,
  signal?: AbortSignal,
  id?: string,
) => Promise<unknown>;
const paths = {
  store:
    'M4 4h16v2H4zm1 3h14l1 5a2 2 0 0 1-1 1.7V20H5v-6.3A2 2 0 0 1 4 12zm2 7v4h10v-4z',
  plugin:
    'M20 11h-2V7a2 2 0 0 0-2-2h-3V3h-2v2H8a2 2 0 0 0-2 2v3H4v4h2v3a2 2 0 0 0 2 2h3v2h2v-2h3a2 2 0 0 0 2-2v-2h2z',
  search:
    'M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-1.4 1.4l.3.3v.8l5 5 1.5-1.5zm-5 0a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9z',
  settings:
    'M19.14 12.94a7.85 7.85 0 0 0 0-1.88l2.03-1.58-2-3.46-2.39.96a7.4 7.4 0 0 0-1.63-.94L14.79 3h-4l-.36 3.04c-.59.24-1.13.56-1.63.94l-2.39-.96-2 3.46 2.03 1.58a7.85 7.85 0 0 0 0 1.88l-2.03 1.58 2 3.46 2.39-.96c.5.38 1.04.7 1.63.94l.36 3.04h4l.36-3.04c.59-.24 1.13-.56 1.63-.94l2.39.96 2-3.46zM12.79 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z',
  chevron: 'M9 6 7.6 7.4 12.2 12l-4.6 4.6L9 18l6-6z',
};
function Icon({
  name,
  color = '#2B8CEE',
  size = 24,
}: {
  name: keyof typeof paths;
  color?: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={paths[name]} fill={color} />
    </Svg>
  );
}
type Palette = ReturnType<typeof useCalm>;
function PluginCard({
  english,
  plugin,
  inspect,
  refreshEpoch,
  onSettled,
  colors,
  onManage,
  onToggle,
  onPluginSearch,
  onFunction,
}: {
  english: boolean;
  plugin: Plugin;
  inspect?: Inspect;
  refreshEpoch: number;
  onSettled: (id: string, epoch: number) => void;
  colors: Palette;
  onManage: (id: string) => void;
  onToggle: (id: string, enabled: boolean) => void;
  onPluginSearch?: (id: string) => void;
  onFunction?: (id: string, action: Record<string, unknown>) => void;
}) {
  const [result, setResult] = useState<{
      bundle: string;
      uri: string;
      error: string;
      name: string;
      version: string;
      functions: DiscoverFunction[];
    } | null>(null),
    [failed, setFailed] = useState(''),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!plugin.bundle || !inspect) return;
    let active = true,
      finished = false;
    const controller = new AbortController(),
      bundle = plugin.bundle;
    const finish = (
      uri: string,
      error: string,
      functions: DiscoverFunction[] = [],
      name = '',
      version = '',
    ) => {
      if (!active || finished) return;
      finished = true;
      clearTimeout(timer);
      setResult({ bundle, uri, error, functions, name, version });
      onSettled(plugin.id, refreshEpoch);
    };
    const timer = setTimeout(() => {
      controller.abort();
      finish('', english ? 'Loading timed out' : '加载超时');
    }, 5000);
    setResult(null);
    setFailed('');
    void Promise.resolve()
      .then(() => inspect(bundle, controller.signal, plugin.id))
      .then(value => {
        const root =
            value && typeof value === 'object' && !Array.isArray(value)
              ? (value as Record<string, unknown>)
              : {},
          data =
            root.data &&
            typeof root.data === 'object' &&
            !Array.isArray(root.data)
              ? (root.data as Record<string, unknown>)
              : {};
        const raw = root.iconUrl ?? data.iconUrl,
          uri = typeof raw === 'string' ? raw.trim() : '';
        finish(
          /^https?:\/\//i.test(uri) ? uri : '',
          '',
          discoverFunctions(value, plugin.id),
          String(root.name ?? data.name ?? '').trim(),
          String(root.version ?? data.version ?? '').trim(),
        );
      })
      .catch(error =>
        finish('', error instanceof Error ? error.message : String(error)),
      );
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    plugin.id,
    plugin.bundle,
    inspect,
    refreshEpoch,
    retry,
    onSettled,
    english,
  ]);
  const needsInfo = !!plugin.bundle && !!inspect,
    current = result?.bundle === plugin.bundle ? result : null,
    loading = needsInfo && !current;
  const t = (zh: string, en: string) => (english ? en : zh);
  const row = { flexDirection: 'row' as const, alignItems: 'center' as const };
  const card = {
    borderRadius: 16,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden' as const,
    marginBottom: 8,
  };
  const body = { ...row, paddingHorizontal: 12, paddingVertical: 11, gap: 10 };
  const logo = {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: colors.bg,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  };
  if (loading)
    return (
      <View
        accessibilityLabel={t('加载', 'Loading ') + plugin.name}
        style={[card, body]}
      >
        <View style={logo} />
        <View style={{ gap: 6, flex: 1 }}>
          <View
            style={{
              height: 12,
              width: 120,
              maxWidth: '100%',
              backgroundColor: colors.bg,
              borderRadius: 6,
            }}
          />
          <View
            style={{
              height: 10,
              width: 64,
              backgroundColor: colors.bg,
              borderRadius: 5,
            }}
          />
        </View>
      </View>
    );
  if (current?.error)
    return (
      <View style={[card, body]}>
        <View style={logo}>
          <Text
            style={{ fontWeight: '700', fontSize: 19, color: colors.danger }}
          >
            !
          </Text>
        </View>
        <Text
          numberOfLines={3}
          accessibilityRole="alert"
          style={{
            flex: 1,
            fontSize: 14,
            lineHeight: 20,
            color: colors.danger,
          }}
        >
          {t('插件信息加载失败: ', 'Failed to load plugin info: ') +
            current.error}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('重试', 'Retry ') + plugin.name}
          onPress={() => setRetry(value => value + 1)}
          style={{ padding: 8 }}
        >
          <Text style={{ color: colors.accent, fontWeight: '600' }}>
            {t('重试', 'Retry')}
          </Text>
        </Pressable>
      </View>
    );
  const uri = current?.uri ?? '',
    name = current?.name || plugin.name || t('插件能力', 'Plugin Capability');
  const version = plugin.version?.trim() || current?.version || '';
  const iconButton = {
    width: 38,
    height: 40,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  };
  return (
    <View style={card}>
      <View style={body}>
        <View
          style={{
            ...logo,
            overflow: 'hidden',
            opacity: plugin.enabled ? 1 : 0.62,
            borderColor: colors.border,
            borderWidth: 1,
            backgroundColor: plugin.enabled ? colors.accent + '1C' : colors.bg,
          }}
        >
          {uri && failed !== uri ? (
            <Image
              source={{ uri }}
              onError={() => setFailed(uri)}
              style={{ width: 38, height: 38 }}
            />
          ) : (
            <Text
              style={{
                fontWeight: '700',
                fontSize: 17,
                color: plugin.enabled ? colors.accent : colors.secondary,
              }}
            >
              {Array.from(name)[0]?.toUpperCase()}
            </Text>
          )}
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ ...row, gap: 6 }}>
            <Text
              numberOfLines={1}
              style={{
                flexShrink: 1,
                fontSize: 16,
                lineHeight: 20,
                fontWeight: '600',
                color: plugin.enabled ? colors.text : colors.secondary,
              }}
            >
              {name}
            </Text>
            {!plugin.enabled && (
              <Text
                numberOfLines={1}
                style={{
                  paddingHorizontal: 6,
                  paddingVertical: 2,
                  backgroundColor: colors.bg,
                  borderRadius: 6,
                  fontSize: 11,
                  color: colors.secondary,
                }}
              >
                {t('已关闭', 'Disabled')}
              </Text>
            )}
          </View>
          {!!version && (
            <Text
              numberOfLines={1}
              style={{
                fontVariant: ['tabular-nums'],
                fontSize: 12,
                color: colors.hint,
              }}
            >
              {/^v/i.test(version) ? version : 'v' + version}
            </Text>
          )}
        </View>
        <View testID="plugin-card-actions" style={{ ...row, gap: 2 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('搜索', 'Search ') + name}
            disabled={!plugin.enabled}
            onPress={() => onPluginSearch?.(plugin.id)}
            style={{ ...iconButton, opacity: plugin.enabled ? 1 : 0.35 }}
          >
            <Icon name="search" color={colors.secondary} size={20} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('管理', 'Manage ') + name}
            onPress={() => onManage(plugin.id)}
            style={iconButton}
          >
            <Icon name="settings" color={colors.secondary} size={20} />
          </Pressable>
          <Switch
            accessibilityLabel={name + t('启用', ' enabled')}
            trackColor={{ false: colors.hint, true: colors.accent }}
            value={plugin.enabled}
            onValueChange={value => onToggle(plugin.id, value)}
          />
        </View>
      </View>
      {plugin.enabled && !!current?.functions.length && (
        <View
          style={{
            ...row,
            flexWrap: 'wrap',
            gap: 7,
            paddingHorizontal: 12,
            paddingTop: 9,
            paddingBottom: 10,
            borderTopWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.bg + '8C',
          }}
        >
          {current.functions.map((item, index) => (
            <Pressable
              key={index}
              accessibilityRole="button"
              accessibilityLabel={item.title}
              disabled={!item.enabled}
              onPress={() => onFunction?.(plugin.id, item.action)}
              style={({ pressed }) => ({
                ...row,
                maxWidth: '100%',
                minHeight: 32,
                gap: 4,
                paddingLeft: 10,
                paddingRight: item.enabled ? 7 : 10,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: pressed ? colors.accent : colors.border,
                backgroundColor: pressed
                  ? colors.accent + '1C'
                  : colors.surface,
                opacity: item.enabled ? 1 : 0.5,
              })}
            >
              <Text
                numberOfLines={1}
                style={{
                  flexShrink: 1,
                  fontSize: 13,
                  fontWeight: '500',
                  color: colors.text,
                }}
              >
                {item.title}
              </Text>
              {item.enabled && (
                <Text style={{ color: colors.hint, fontSize: 16 }}>›</Text>
              )}
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

/** 发现页按源版展示商店入口和已安装插件卡片。 */
export function DiscoverPage({
  plugins,
  onStore,
  onManage,
  onToggle,
  onPluginSearch,
  onFunction,
  inspect,
  english = false,
  dark = false,
}: {
  plugins: readonly Plugin[];
  onStore: () => void;
  onManage: (id: string) => void;
  onToggle: (id: string, enabled: boolean) => void;
  onPluginSearch?: (id: string) => void;
  onFunction?: (id: string, action: Record<string, unknown>) => void;
  inspect?: Inspect;
  english?: boolean;
  dark?: boolean;
}) {
  const colors = useCalm(dark),
    t = (zh: string, en: string) => (english ? en : zh);
  const [refreshEpoch, setRefreshEpoch] = useState(0),
    [refreshing, setRefreshing] = useState(false);
  const batch = useRef<{ epoch: number; pending: Set<string> }>({
    epoch: 0,
    pending: new Set(),
  });
  const onSettled = useCallback((id: string, epoch: number) => {
    if (batch.current.epoch !== epoch) return;
    batch.current.pending.delete(id);
    if (batch.current.pending.size === 0) setRefreshing(false);
  }, []);
  const pluginIds = plugins
    .filter(plugin => !!plugin.bundle && !!inspect)
    .map(plugin => plugin.id)
    .join('\u0000');
  useEffect(() => {
    const active = new Set(pluginIds ? pluginIds.split('\u0000') : []);
    for (const id of batch.current.pending)
      if (!active.has(id)) batch.current.pending.delete(id);
    if (batch.current.pending.size === 0) setRefreshing(false);
  }, [pluginIds]);
  const refresh = () => {
    const epoch = batch.current.epoch + 1,
      pending = new Set(
        plugins
          .filter(plugin => !!plugin.bundle && !!inspect)
          .map(plugin => plugin.id),
      );
    batch.current = { epoch, pending };
    setRefreshing(pending.size > 0);
    setRefreshEpoch(epoch);
  };
  const store = t('插件商店', 'Plugin Store');
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView
        alwaysBounceVertical
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
        contentContainerStyle={{ alignItems: 'center', paddingBottom: 120 }}
      >
        <View style={{ width: '100%', maxWidth: 880, padding: 12 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={store}
            onPress={onStore}
            style={({ pressed }) => ({
              padding: 12,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: colors.border,
              backgroundColor: colors.surface,
              opacity: pressed ? 0.7 : 1,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
            })}
          >
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 11,
                backgroundColor: colors.accent + '1C',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name="store" color={colors.accent} size={21} />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <Text
                style={{ fontSize: 16, fontWeight: '600', color: colors.text }}
              >
                {store}
              </Text>
              <Text style={{ fontSize: 13, color: colors.secondary }}>
                {t('浏览安装', 'Browse & Install')}
              </Text>
            </View>
            <Text style={{ color: colors.hint, fontSize: 24 }}>›</Text>
          </Pressable>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              marginTop: 16,
              marginBottom: 8,
              paddingHorizontal: 4,
            }}
          >
            <Text
              accessibilityRole="header"
              style={{ fontSize: 16, fontWeight: '600', color: colors.text }}
            >
              {t('插件管理', 'Plugin Management')}
            </Text>
            {!!plugins.length && (
              <Text style={{ color: colors.secondary, fontSize: 13 }}>
                {plugins.length}
              </Text>
            )}
          </View>
          {!plugins.length && (
            <View
              style={{ alignItems: 'center', paddingVertical: 36, gap: 12 }}
            >
              <Icon name="plugin" color={colors.hint} size={34} />
              <Text style={{ color: colors.secondary, textAlign: 'center' }}>
                {t(
                  '暂无可用插件，去插件商店安装一个吧~',
                  'No plugins available. Go to the plugin store to install one~',
                )}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={store}
                onPress={onStore}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 9,
                  borderRadius: 10,
                  backgroundColor: colors.accent + '1C',
                }}
              >
                <Text style={{ color: colors.accent, fontWeight: '600' }}>
                  {store}
                </Text>
              </Pressable>
            </View>
          )}
          {plugins.map(plugin => (
            <PluginCard
              key={JSON.stringify([plugin.id, plugin.inspectionKey])}
              plugin={plugin}
              english={english}
              inspect={inspect}
              refreshEpoch={refreshEpoch}
              onSettled={onSettled}
              colors={colors}
              onManage={onManage}
              onToggle={onToggle}
              onPluginSearch={onPluginSearch}
              onFunction={onFunction}
            />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
