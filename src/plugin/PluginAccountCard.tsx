import {useCalm} from '../ui/useCalm';
import React, { useEffect, useState } from 'react';
import { Text } from '../ui/AppText';
import { ActivityIndicator, Image, Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import {
  loadPluginUserInfo,
  type PluginAccount,
  type PluginUserInfo,
} from './pluginSettings';
import type { ComicPluginRuntime } from './unifiedComicPlugin';

export function PluginAccountCard({
  account,
  plugin,
  dark,
  english: en,
  busy,
  onLogin,
}: {
  account: PluginAccount;
  plugin: ComicPluginRuntime;
  dark: boolean;
  english: boolean;
  busy: boolean;
  onLogin: () => void;
}) {
  const c = useCalm(dark);
  const [data, setData] = useState<PluginUserInfo | null>(null);
  const [failed, setFailed] = useState(false),
    [retry, setRetry] = useState(0),
    [avatarError, setAvatarError] = useState(false);
  useEffect(() => {
    let active = true;
    setData(null);
    setFailed(false);
    setAvatarError(false);
    if (account.canShowUserInfo)
      void loadPluginUserInfo(plugin).then(
        result => {
          if (active) setData(result);
        },
        () => {
          if (active) setFailed(true);
        },
      );
    return () => {
      active = false;
    };
  }, [account, plugin, retry]);
  if (!account.canShowUserInfo && !account.loginSupported) return null;
  const uri = data?.avatarUrl || data?.avatarPath || '';
  const showAvatar =
    !avatarError && /^(https?:\/\/|data:image\/)/i.test(uri);
  const title = data?.title || (en ? 'User info' : '用户信息');
  const login = account.loginTitle || (en ? 'Account login' : '账号登录');
  const surface = {
    backgroundColor: c.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: c.border,
  };
  return (
    <View style={{ gap: 8, marginTop: 12, paddingHorizontal: 2 }}>
      <Text
        accessibilityRole="header"
        style={{
          paddingHorizontal: 2,
          color: c.secondary,
          fontSize: 14,
          fontWeight: '600',
        }}
      >
        {title}
      </Text>
      {account.canShowUserInfo &&
        (failed ? (
          <View style={{ ...surface, padding: 10, alignItems: 'center' }}>
            <Text accessibilityRole="alert" style={{ color: c.danger }}>
              {en ? 'Failed to load user info' : '用户信息加载失败'}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={en ? 'Retry' : '重试'}
              onPress={() => setRetry(x => x + 1)}
              style={{ padding: 12 }}
            >
              <Text style={{ color: c.accent }}>{en ? 'Retry' : '重试'}</Text>
            </Pressable>
          </View>
        ) : !data ? (
          <View style={{ ...surface, paddingVertical: 18 }}>
            <ActivityIndicator color={c.accent} />
          </View>
        ) : !data.lines.length && !uri ? (
          <Text style={{ color: c.hint }}>
            {en ? 'No user info' : '暂无用户信息'}
          </Text>
        ) : (
          <View
            style={{
              ...surface,
              paddingHorizontal: 14,
              paddingVertical: 12,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <View
              style={{
                width: 56,
                height: 56,
                borderRadius: 28,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: dark ? '#232B3E' : '#EDF3FA',
                overflow: 'hidden',
              }}
            >
              {showAvatar ? (
                <Image
                  style={{ width: 56, height: 56 }}
                  source={{ uri }}
                  onError={() => setAvatarError(true)}
                />
              ) : (
                <Svg width={28} height={28} viewBox="0 0 24 24">
                  <Path
                    fill={c.hint}
                    d="M12 12a4 4 0 100-8 4 4 0 000 8zm0 2c-4.4 0-8 2-8 4v2h16v-2c0-2-3.6-4-8-4z"
                  />
                </Svg>
              )}
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              {data.lines.map((line, i) => (
                <Text
                  key={i}
                  numberOfLines={1}
                  style={{
                    color: i ? c.secondary : c.text,
                    fontSize: i ? 14 : 16,
                    fontWeight: i ? '400' : '600',
                  }}
                >
                  {line}
                </Text>
              ))}
            </View>
          </View>
        ))}
      {account.loginSupported && (
        <View style={{ gap: 6 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={login}
            disabled={busy}
            onPress={onLogin}
            style={{
              minHeight: 46,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              borderRadius: 14,
              opacity: busy ? 0.5 : 1,
              backgroundColor: c.accent,
            }}
          >
            <Svg width={20} height={20} viewBox="0 0 24 24">
              <Path
                stroke={c.surface}
                strokeWidth={2}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M11 4h9v16h-9M3 12h12m-5-5 5 5-5 5"
              />
            </Svg>
            <Text style={{ color: c.surface, fontWeight: '600', fontSize: 15 }}>
              {login}
            </Text>
          </Pressable>
          {!!account.loginSubtitle && (
            <Text style={{ paddingHorizontal: 4, color: c.hint, fontSize: 13 }}>
              {account.loginSubtitle}
            </Text>
          )}
        </View>
      )}
    </View>
  );
}
