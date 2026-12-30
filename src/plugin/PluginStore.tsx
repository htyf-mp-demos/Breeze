import {useCalm} from '../ui/useCalm';
import React, {
  useEffect,
  useState,
  useMemo,
  useRef,
  useCallback,
} from 'react';
import { Text, TextInput } from '../ui/AppText';
import { ActivityIndicator, FlatList, Image, KeyboardAvoidingView, Linking, Platform, Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { InTreeOverlay } from '../ui/InTreeOverlay';
import {
  cloudAuthor,
  cloudRepository,
  filterCloudPlugins,
  webLink,
  type CloudPlugin,
} from './cloudCatalog';

type Colors = ReturnType<typeof useCalm>;
const paths = {
  refresh: 'M20 5v6h-6M20 11a8 8 0 1 0-2 7',
  folder: 'M3 17V5h6l2 3h9v3M3 19l3-8h16l-3 8z',
  globe: 'M21 12a9 9 0 1 0-18 0 9 9 0 0 0 18 0M3 12h18M12 3q-8 9 0 18 8-9 0-18',
  search: 'M17 10a7 7 0 1 0-14 0 7 7 0 0 0 14 0M15 15l6 6',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  code: 'M8 6l-6 6 6 6m8-12 6 6-6 6',
  home: 'M2 12 12 3l10 9M5 10v11h5v-6h4v6h5V10',
  plugin:
    'M4 4h6a3 3 0 1 1 6 0h4v6a3 3 0 1 0 0 6v4h-6a3 3 0 1 0-6 0H4v-6a3 3 0 1 0 0-6z',
  off: 'M3 3l18 18M6 9a5 5 0 0 0 1 10h10M10 5a7 7 0 0 1 9 7 4 4 0 0 1 2 4',
};
function Icon({
  name,
  color,
  size = 17,
}: {
  name: keyof typeof paths;
  color: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={paths[name]}
        fill="none"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
type ActionProps = {
  c: Colors;
  label: string;
  onPress: () => void;
  icon?: keyof typeof paths;
  disabled?: boolean;
  tone?: 'main' | 'secondary' | 'ghost';
  loading?: boolean;
};
function Action({
  c,
  label,
  onPress,
  icon,
  disabled,
  tone = 'ghost',
  loading,
}: ActionProps) {
  const color = tone === 'main' ? c.accent : c.secondary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        maxWidth: '100%',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: 9,
        minHeight: 34,
        borderRadius: 10,
        opacity: disabled && !loading ? 0.5 : pressed ? 0.7 : 1,
        backgroundColor:
          tone === 'main'
            ? c.accent + '1C'
            : tone === 'secondary'
              ? c.border
              : 'transparent',
      })}
    >
      {loading ? (
        <ActivityIndicator size="small" color={color} />
      ) : (
        icon && <Icon name={icon} color={color} />
      )}
      <Text style={{ fontWeight: '600', flexShrink: 1, fontSize: 13, color }}>
        {label}
      </Text>
    </Pressable>
  );
}
function Logo({ uri, c }: { uri?: string; c: Colors }) {
  const [failed, setFailed] = useState('');
  return (
    <View
      style={{
        width: 44,
        height: 44,
        borderRadius: 12,
        overflow: 'hidden',
        backgroundColor: c.bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {uri && uri !== failed && (webLink(uri) || /^data:image\//i.test(uri)) ? (
        <Image
          source={{ uri }}
          style={{ width: 44, height: 44 }}
          onError={() => setFailed(uri)}
        />
      ) : (
        <Icon name="plugin" color={c.hint} size={22} />
      )}
    </View>
  );
}
export type StoreInstall =
  | { kind: 'cloud'; item: CloudPlugin }
  | { kind: 'local' }
  | { kind: 'network'; url: string };
type Props = {
  dark: boolean;
  english: boolean;
  installed: readonly { id: string; version: string }[];
  load: () => Promise<CloudPlugin[]>;
  install: (request: StoreInstall) => void;
  busy: boolean;
  message: string;
  error: string;
  header: (
    title: string,
    action: {
      label: string;
      disabled: boolean;
      onPress: () => void;
      icon: React.ReactNode;
    },
  ) => React.ReactNode;
};
export function PluginStore({
  dark,
  english,
  load,
  installed,
  install,
  busy,
  message,
  error,
  header,
}: Props) {
  const c = useCalm(dark),
    t = (zh: string, en: string) => (english ? en : zh);
  const [query, setQuery] = useState(''),
    [items, setItems] = useState<CloudPlugin[]>([]);
  const [loading, setLoading] = useState(true),
    [failure, setFailure] = useState(''),
    [linkError, setLinkError] = useState('');
  const [url, setUrl] = useState<string | null>(null),
    [invalid, setInvalid] = useState(false);
  const ticket = useRef(0);
  const refresh = useCallback(async () => {
    const id = ++ticket.current;
    setLoading(true);
    try {
      const data = await load();
      if (id === ticket.current) {
        setItems(data);
        setFailure('');
      }
    } catch (e) {
      if (id === ticket.current)
        setFailure(e instanceof Error ? e.message : String(e));
    } finally {
      if (id === ticket.current) setLoading(false);
    }
  }, [load]);
  useEffect(() => {
    void refresh();
    return () => {
      ticket.current++;
    };
  }, [refresh]);
  const results = useMemo(
    () => filterCloudPlugins(items, query),
    [items, query],
  );
  const versions = useMemo(
    () => new Map(installed.map(entry => [entry.id, entry.version])),
    [installed],
  );
  const submit = () => {
    if (busy || url === null) return;
    if (!url.trim()) {
      setInvalid(true);
      return;
    }
    setUrl(null);
    install({ kind: 'network', url: url.trim() });
  };
  const open = async (value: string) => {
    setLinkError('');
    try {
      if (!webLink(value)) throw Error();
      await Linking.openURL(value);
    } catch {
      setLinkError(t('无法打开链接', 'Cannot open link') + ' ' + value);
    }
  };
  const reload = {
    onPress: refresh,
    disabled: loading,
    label: t('刷新', 'Refresh'),
  };
  const titleStyle = {
    fontSize: 16,
    fontWeight: '600' as const,
    color: c.text,
  };
  const input = {
    color: c.text,
    fontSize: 15,
    minHeight: 46,
    paddingHorizontal: 10,
  };
  const flexRow = {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  };
  const warning = (text: string) =>
    text ? (
      <Text
        accessibilityRole="alert"
        style={{
          padding: 12,
          borderRadius: 12,
          color: c.danger,
          backgroundColor: c.danger + '12',
          marginVertical: 6,
        }}
      >
        {text}
      </Text>
    ) : null;
  const blank = items.length
    ? t('没有匹配的插件', 'No matching plugins')
    : t('暂无云端插件', 'No cloud plugins');
  return (
    <>
      {header(t('插件商店', 'Plugin Store'), {
        ...reload,
        icon: <Icon name="refresh" color={c.text} size={22} />,
      })}
      <FlatList
        style={{ flex: 1, width: '100%', maxWidth: 840, alignSelf: 'center' }}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 12,
          paddingBottom: 32,
        }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        data={results}
        keyExtractor={(item, i) => item.id + '-' + i}
        ListHeaderComponent={
          <>
            <View
              style={{
                ...flexRow,
                backgroundColor: c.surface,
                borderRadius: 14,
                paddingLeft: 14,
                borderColor: c.border,
                borderWidth: 1,
              }}
            >
              <Icon name="search" color={c.hint} size={20} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                autoCorrect={false}
                autoCapitalize="none"
                placeholder={t(
                  '搜索插件名称或作者...',
                  'Search plugin name or author...',
                )}
                placeholderTextColor={c.hint}
                style={[input, { flex: 1 }]}
              />
            </View>
            <View
              style={{
                ...flexRow,
                flexWrap: 'wrap',
                gap: 8,
                marginTop: 12,
                marginBottom: 18,
              }}
            >
              <Action
                c={c}
                label={t('本地安装', 'Local install')}
                icon="folder"
                tone="main"
                disabled={busy}
                onPress={() => install({ kind: 'local' })}
              />
              <Action
                c={c}
                label={t('网络安装', 'Network install')}
                icon="globe"
                tone="secondary"
                disabled={busy}
                onPress={() => {
                  setInvalid(false);
                  setUrl('');
                }}
              />
            </View>
            {(busy || !!message) && (
              <View
                style={{
                  ...flexRow,
                  gap: 8,
                  padding: 12,
                  borderRadius: 12,
                  backgroundColor: c.accent + '14',
                  marginBottom: 12,
                }}
              >
                {busy && <ActivityIndicator color={c.accent} />}
                <Text style={{ flex: 1, color: c.accent }}>
                  {busy ? t('正在安装插件…', 'Installing plugin…') : message}
                </Text>
              </View>
            )}
            {warning(error || linkError)}
            <View style={{ ...flexRow, gap: 8, marginBottom: 10 }}>
              <Text style={titleStyle}>{t('云端插件', 'Cloud plugins')}</Text>
              {!!items.length && (
                <Text style={{ color: c.secondary }}>{results.length}</Text>
              )}
              <View style={{ flex: 1 }} />
              <Pressable
                disabled={loading}
                onPress={refresh}
                accessibilityRole="button"
                accessibilityLabel={reload.label}
                style={{
                  width: 32,
                  height: 32,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {loading ? (
                  <ActivityIndicator color={c.accent} />
                ) : (
                  <Icon name="refresh" size={18} color={c.secondary} />
                )}
              </Pressable>
            </View>
          </>
        }
        ListEmptyComponent={
          <View style={{ alignItems: 'center', paddingVertical: 28, gap: 10 }}>
            {!items.length && failure ? (
              <>
                {warning(failure)}
                <Action
                  c={c}
                  label={t('重试', 'Retry')}
                  disabled={loading}
                  onPress={refresh}
                  tone="main"
                />
              </>
            ) : loading && !items.length ? (
              <>
                <ActivityIndicator color={c.accent} />
                <Text style={{ color: c.secondary }}>
                  {t('加载中…', 'Loading…')}
                </Text>
              </>
            ) : (
              <>
                <Icon
                  name={items.length ? 'search' : 'off'}
                  size={32}
                  color={c.hint}
                />
                <Text style={{ color: c.secondary }}>{blank}</Text>
              </>
            )}
          </View>
        }
        ListFooterComponent={items.length && failure ? warning(failure)! : undefined}
        renderItem={({ item }) => {
          const version = versions.get(item.id),
            exists = version !== undefined,
            owner = cloudAuthor(item.repo),
            repo = cloudRepository(item);
          const actions = { c, disabled: busy };
          return (
            <View
              style={{
                backgroundColor: c.surface,
                borderWidth: 1,
                borderColor: c.border,
                borderRadius: 16,
                marginBottom: 10,
                padding: 12,
                paddingBottom: 10,
              }}
            >
              <View style={{ flexDirection: 'row', gap: 11 }}>
                <Logo uri={item.iconUrl} c={c} />
                <View style={{ flex: 1 }}>
                  <View style={{ ...flexRow, gap: 6 }}>
                    <Text numberOfLines={1} style={[titleStyle, { flex: 1 }]}>
                      {item.name}
                    </Text>
                    {exists && (
                      <Text
                        style={{
                          fontSize: 12,
                          color: c.accent,
                          backgroundColor: c.accent + '17',
                          paddingHorizontal: 7,
                          paddingVertical: 3,
                          borderRadius: 8,
                        }}
                      >
                        {t('已安装', 'Installed')}
                      </Text>
                    )}
                  </View>
                  <Text
                    numberOfLines={1}
                    style={{
                      fontSize: 12,
                      color: c.hint,
                      lineHeight: 16,
                      marginTop: 3,
                      fontVariant: ['tabular-nums'],
                    }}
                  >
                    {t('云端 ', 'Cloud ') +
                      item.version +
                      (version ? '  ·  ' + t('本地 ', 'Local ') + version : '')}
                  </Text>
                  {!!item.description && (
                    <Text
                      numberOfLines={2}
                      style={{
                        color: c.secondary,
                        fontSize: 14,
                        lineHeight: 20,
                        marginTop: 5,
                      }}
                    >
                      {item.description}
                    </Text>
                  )}
                </View>
              </View>
              <View
                style={{ ...flexRow, flexWrap: 'wrap', gap: 6, marginTop: 10 }}
              >
                {[
                  t('仓库', 'Repo') + ': ' + item.repo,
                  owner && t('作者', 'Author') + ': ' + owner,
                ]
                  .filter(Boolean)
                  .map(tag => (
                    <Text
                      key={tag}
                      numberOfLines={1}
                      style={{
                        maxWidth: '100%',
                        color: c.secondary,
                        backgroundColor: c.bg,
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: 8,
                        fontSize: 12,
                      }}
                    >
                      {tag.length > 40 ? tag.slice(0, 39) + '…' : tag}
                    </Text>
                  ))}
              </View>
              <View
                style={{
                  ...flexRow,
                  flexWrap: 'wrap',
                  justifyContent: 'flex-end',
                  gap: 6,
                  marginTop: 9,
                }}
              >
                {!!item.home && (
                  <Action
                    {...actions}
                    label={t('主页', 'Homepage')}
                    icon="home"
                    onPress={() => void open(item.home!)}
                  />
                )}
                {!!repo && (
                  <Action
                    {...actions}
                    label={t('GitHub 仓库', 'GitHub Repo')}
                    icon="code"
                    onPress={() => void open(repo)}
                  />
                )}
                <Action
                  {...actions}
                  label={
                    exists
                      ? t('下载更新', 'Download update')
                      : t('下载', 'Download')
                  }
                  icon="download"
                  tone={exists ? 'secondary' : 'main'}
                  loading={busy}
                  onPress={() => install({ kind: 'cloud', item })}
                />
              </View>
            </View>
          );
        }}
      />
      {url !== null && (
        <InTreeOverlay onRequestClose={() => setUrl(null)}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={{
              flex: 1,
              backgroundColor: '#0006',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 24,
            }}
          >
            <Pressable
              accessibilityLabel={t('关闭', 'Close')}
              style={{ position: 'absolute', inset: 0 }}
              onPress={() => setUrl(null)}
            />
            <View
              style={{
                maxWidth: 440,
                width: '100%',
                backgroundColor: c.surface,
                padding: 20,
                borderRadius: 20,
                gap: 14,
              }}
            >
              <Text style={titleStyle}>
                {t('从网络添加插件', 'Add plugin from network')}
              </Text>
              <TextInput
                autoFocus
                value={url}
                onChangeText={value => {
                  setInvalid(false);
                  setUrl(value);
                }}
                onSubmitEditing={submit}
                keyboardType="url"
                autoCapitalize="none"
                autoCorrect={false}
                placeholder={t('请输入插件脚本 URL', 'Enter plugin script URL')}
                placeholderTextColor={c.hint}
                style={[input, { borderRadius: 12, backgroundColor: c.bg }]}
              />
              {invalid && warning(t('URL 不能为空', 'URL cannot be empty'))}
              <View style={{ ...flexRow, justifyContent: 'flex-end', gap: 8 }}>
                <Action
                  c={c}
                  label={t('取消', 'Cancel')}
                  onPress={() => setUrl(null)}
                />
                <Action
                  c={c}
                  label={t('确定', 'Confirm')}
                  tone="main"
                  onPress={submit}
                />
              </View>
            </View>
          </KeyboardAvoidingView>
        </InTreeOverlay>
      )}
    </>
  );
}
