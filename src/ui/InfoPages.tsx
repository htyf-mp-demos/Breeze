import {useCalm} from './useCalm';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Text } from './AppText';
import { ActivityIndicator, FlatList, Image, Linking, Pressable, ScrollView, StatusBar, useWindowDimensions, View } from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import jssdk from '@htyf-mp/js-sdk';
import { capsuleRightInset } from './capsule';
import { Notes } from './Notes';
import { InfoDialog } from './InfoDialog';
import messages from './infoMessages.json';
import {
  contributors,
  projectUrl,
  releases,
  sourceVersion,
  type Contributor,
  type Release,
} from './breezeInfo';

type Props = {
  dark: boolean;
  locale: keyof typeof messages;
  onBack: () => void;
};
type Colors = ReturnType<typeof useCalm>;
type Launch = (url: string) => void;

/** 原版的独立路由共用 768 点内容列。只收窄与胶囊相交的标题行。 */
function Page({
  title,
  dark,
  locale,
  onBack,
  children,
  badge,
}: {
  title: string;
  children: (launch: Launch) => React.ReactNode;
  badge?: string;
} & Props) {
  const c = useCalm(dark),
    t = messages[locale],
    row = useRef<React.ComponentRef<typeof View>>(null);
  const [right, setRight] = useState(0),
    [warning, setWarning] = useState('');
  const { width, height } = useWindowDimensions(),
    insets = useSafeAreaInsets();
  const measure = useCallback(
    () =>
      row.current?.measureInWindow((left, top, w, h) => {
        setRight(
          capsuleRightInset(
            { left, top, right: left + w, bottom: top + h },
            jssdk.getMenuButtonBoundingClientRect(),
          ),
        );
      }),
    [],
  );
  useEffect(() => {
    const timer = setTimeout(measure, 300);
    return () => clearTimeout(timer);
  }, [measure, width, height, insets.top, insets.left, insets.right]);
  useEffect(() => {
    if (warning) {
      const timer = setTimeout(() => setWarning(''), 3500);
      return () => clearTimeout(timer);
    }
  }, [warning]);
  async function launch(url: string) {
    try {
      if (!/^https?:\/\//i.test(url)) throw Error('scheme');
      await Linking.openURL(url);
    } catch {
      setWarning(t.changelog.cannotOpenLink.replace('$url', url));
    }
  }
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: c.bg, alignItems: 'center' }}
    >
      <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
      <View style={{ flex: 1, width: '100%', maxWidth: 768 }}>
        <View
          ref={row}
          onLayout={measure}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            minHeight: 54,
            paddingLeft: 8,
            paddingRight: Math.max(right, 16),
            gap: 8,
          }}
        >
          <Pressable
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel={t.back}
            style={{
              width: 44,
              minHeight: 44,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: 30, color: c.text }}>‹</Text>
          </Pressable>
          <Text
            accessibilityRole="header"
            numberOfLines={1}
            style={{ flex: 1, fontSize: 19, fontWeight: '700', color: c.text }}
          >
            {title}
          </Text>
          {badge && (
            <Text style={{ color: c.secondary, fontSize: 12 }}>{badge}</Text>
          )}
        </View>
        {children(launch)}
        {!!warning && (
          <Text
            accessibilityRole="alert"
            style={{ padding: 12, color: c.danger }}
          >
            {warning}
          </Text>
        )}
      </View>
    </SafeAreaView>
  );
}

const card = (c: Colors) => ({
  padding: 16,
  borderRadius: 18,
  backgroundColor: c.surface,
  borderWidth: 1,
  borderColor: c.border,
  gap: 10,
});
function Action({
  label,
  press,
  c,
}: {
  label: string;
  press: () => void;
  c: Colors;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={press}
      style={{
        minHeight: 44,
        justifyContent: 'center',
        paddingHorizontal: 12,
        borderRadius: 14,
        backgroundColor: c.accent + '12',
      }}
    >
      <Text style={{ fontSize: 15, color: c.accent, fontWeight: '600' }}>
        {label}
      </Text>
    </Pressable>
  );
}

/** 项目链接、贡献者头像、社区和完整声明。请求随页面卸载取消。 */
export function AboutPage(props: Props) {
  const { dark, locale } = props,
    c = useCalm(dark),
    t = messages[locale],
    a = t.about;
  const [people, setPeople] = useState<Contributor[]>(),
    [failed, setFailed] = useState(false),
    [dialog, setDialog] = useState(false);
  useEffect(() => {
    const task = new AbortController();
    contributors(task.signal).then(
      result => {
        if (!task.signal.aborted) setPeople(result);
      },
      () => {
        if (!task.signal.aborted) setFailed(true);
      },
    );
    return () => task.abort();
  }, []);
  const title = { fontSize: 16, fontWeight: '600' as const, color: c.text },
    copy = { fontSize: 14, lineHeight: 21, color: c.secondary };
  const version = a.version.replace('$version', sourceVersion);
  return (
    <Page {...props} title={a.title} badge={sourceVersion}>
      {launch => (
        <ScrollView
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}
        >
          <View style={{ alignItems: 'center', gap: 10, paddingVertical: 10 }}>
            <Image
              source={require('../assets/app-icon.png')}
              style={{ width: 84, height: 84, borderRadius: 24 }}
            />
            <Text style={{ fontWeight: '700', fontSize: 22, color: c.text }}>
              Breeze
            </Text>
            <Text style={{ color: c.accent }}>{version}</Text>
          </View>
          <View style={card(c)}>
            <Text style={title}>{a.projectAddress}</Text>
            <Text style={copy}>{a.projectAddressDesc}</Text>
            <Action
              label={a.projectLink}
              press={() => launch(projectUrl)}
              c={c}
            />
          </View>
          <View style={card(c)}>
            <Text style={title}>
              {a.contributors}{' '}
              {people &&
                a.contributorsCount.replace('$count', String(people.length))}
            </Text>
            {failed ? (
              <Text accessibilityRole="alert" style={copy}>
                {a.fetchFailed}
              </Text>
            ) : !people ? (
              <ActivityIndicator color={c.accent} />
            ) : (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {people.map(p => (
                  <Pressable
                    key={p.login}
                    accessibilityRole="link"
                    accessibilityLabel={a.contributionsTooltip
                      .replace('$login', p.login)
                      .replace('$count', String(p.contributions))}
                    onPress={() => launch(p.html_url)}
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      backgroundColor: c.bg,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ color: c.accent }}>
                      {p.login[0]?.toUpperCase()}
                    </Text>
                    {/^https:\/\//.test(p.avatar_url) && (
                      <Image
                        source={{ uri: p.avatar_url }}
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 22,
                          position: 'absolute',
                        }}
                      />
                    )}
                  </Pressable>
                ))}
              </View>
            )}
          </View>
          <View style={card(c)}>
            <Text style={title}>{a.contact}</Text>
            <Text style={copy}>{a.contactDesc}</Text>
            <Action
              c={c}
              label={'Telegram · ' + a.telegramDesc}
              press={() => launch('https://t.me/breeze_zh_cn')}
            />
            <Action
              c={c}
              label={'Matrix · ' + a.matrixDesc}
              press={() => launch('https://matrix.to/#/@deretame:matrix.org')}
            />
          </View>
          <View style={card(c)}>
            <Text style={title}>{a.feedback}</Text>
            <Text style={copy}>{a.feedbackDesc}</Text>
            <Action
              c={c}
              label={a.feedbackLink}
              press={() => launch(projectUrl + '/issues')}
            />
          </View>
          <View style={{ alignItems: 'center', gap: 20, marginTop: 8 }}>
            <Action label={a.disclaimer} press={() => setDialog(true)} c={c} />
            <Text style={{ color: c.hint }}>{version}</Text>
          </View>
          {dialog && (
            <InfoDialog
              title={a.disclaimerTitle}
              close={t.close}
              dark={dark}
              onClose={() => setDialog(false)}
            >
              {([1, 2, 3, 4, 5, 6, 7, 8] as const).map(n => (
                <View key={n} style={{ gap: 6 }}>
                  <Text style={title}>{a[`disclaimerItem${n}Title`]}</Text>
                  <Text style={copy}>{a[`disclaimerItem${n}Content`]}</Text>
                </View>
              ))}
              <Text style={title}>{a.disclaimerImportant}</Text>
              <Text style={copy}>{a.disclaimerImportantContent}</Text>
            </InfoDialog>
          )}
        </ScrollView>
      )}
    </Page>
  );
}

function localTime(value: string) {
  const d = new Date(value),
    two = (n: number) => String(n).padStart(2, '0');
  return (
    d.getFullYear() +
    '-' +
    two(d.getMonth() + 1) +
    '-' +
    two(d.getDate()) +
    ' ' +
    two(d.getHours()) +
    ':' +
    two(d.getMinutes())
  );
}

/** 首屏失败可重试。刷新和翻页互斥，失败时保留旧列表与下一页页码。 */
export function ChangelogPage(props: Props) {
  const c = useCalm(props.dark),
    t = messages[props.locale],
    m = t.changelog;
  const [items, setItems] = useState<Release[]>([]),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(true);
  const task = useRef<AbortController | null>(null),
    next = useRef(1),
    refreshing = useRef(true);
  const load = useCallback(async (refresh: boolean) => {
    if (task.current || (!refresh && !next.current)) return;
    const current = new AbortController(),
      page = refresh ? 1 : next.current;
    refreshing.current = refresh;
    task.current = current;
    setLoading(true);
    setError('');
    try {
      const data = await releases(page, current.signal);
      if (current.signal.aborted) return;
      next.current = data.length < 20 ? 0 : page + 1;
      setItems(old => (refresh ? data : old.concat(data)));
    } catch (e) {
      if (!current.signal.aborted) setError(String(e));
    } finally {
      if (task.current === current) {
        task.current = null;
        setLoading(false);
      }
    }
  }, []);
  useEffect(() => {
    void load(true);
    return () => {
      task.current?.abort();
      task.current = null;
    };
  }, [load]);
  return (
    <Page {...props} title={m.title}>
      {launch => (
        <FlatList
          data={items}
          keyExtractor={item => item.tag_name}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingVertical: 12,
            gap: 12,
            flexGrow: 1,
          }}
          refreshing={loading && items.length > 0 && refreshing.current}
          onRefresh={() => load(true)}
          onScroll={({ nativeEvent: e }) => {
            if (
              !error &&
              e.contentOffset.y + e.layoutMeasurement.height >=
                e.contentSize.height - 400
            )
              void load(false);
          }}
          ListEmptyComponent={
            <View
              style={{
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 12,
              }}
            >
              {loading ? (
                <>
                  <ActivityIndicator color={c.accent} />
                  <Text style={{ color: c.secondary }}>{t.about.loading}</Text>
                </>
              ) : error ? (
                <>
                  <Text style={{ color: c.text }}>{m.checkNetwork}</Text>
                  <Text numberOfLines={3} style={{ color: c.secondary }}>
                    {error}
                  </Text>
                  <Action label={m.retry} press={() => load(true)} c={c} />
                </>
              ) : (
                <Text style={{ color: c.secondary }}>{m.empty}</Text>
              )}
            </View>
          }
          ListFooterComponent={
            items.length && error ? (
              <View>
                <Text accessibilityRole="alert" style={{ color: c.danger }}>
                  {m.loadFailedWithError.replace('$error', error)}
                </Text>
                <Action
                  c={c}
                  label={m.retry}
                  press={() => load(refreshing.current)}
                />
              </View>
            ) : items.length && loading ? (
              <ActivityIndicator color={c.accent} />
            ) : undefined
          }
          renderItem={({ item }) => (
            <View style={card(c)}>
              <View
                style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
              >
                <View style={{ flex: 1, gap: 6 }}>
                  <Text style={{ fontWeight: '700', color: c.accent }}>
                    {item.tag_name} {item.prerelease ? 'Pre' : ''}{' '}
                    {item.draft ? 'Draft' : ''}
                  </Text>
                  <Text style={{ color: c.hint, fontSize: 12 }}>
                    {m.publishedAt.replace(
                      '$date',
                      localTime(item.published_at),
                    )}
                  </Text>
                </View>
                <Pressable
                  onPress={() => launch(item.html_url)}
                  accessibilityLabel={m.viewInBrowser}
                  accessibilityRole="link"
                  style={{
                    minWidth: 44,
                    minHeight: 44,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ color: c.accent, fontSize: 22 }}>↗</Text>
                </Pressable>
              </View>
              <Notes c={c} body={item.body} launch={launch} />
              {item.assets.length > 0 && (
                <View
                  style={{
                    borderTopWidth: 1,
                    borderColor: c.border,
                    paddingTop: 12,
                    gap: 8,
                  }}
                >
                  <Text style={{ color: c.secondary, fontWeight: '600' }}>
                    {m.attachments} · {item.assets.length}
                  </Text>
                  {item.assets.map(asset => (
                    <Action
                      key={asset.browser_download_url}
                      c={c}
                      label={
                        asset.name +
                        ' · ' +
                        (asset.size / 1048576).toFixed(1) +
                        ' MB'
                      }
                      press={() => launch(asset.browser_download_url)}
                    />
                  ))}
                </View>
              )}
            </View>
          )}
        />
      )}
    </Page>
  );
}
