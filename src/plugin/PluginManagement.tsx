import {useCalm} from '../ui/useCalm';
import React, { useEffect, useRef, useState } from 'react';
import { Text, TextInput } from '../ui/AppText';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { InTreeOverlay } from '../ui/InTreeOverlay';
import { Section, Row } from './PluginSettingsView';
import type { InstalledPlugin } from './pluginRegistry';
import type { PluginDebug } from './pluginDebug';

type Props = {
  item: InstalledPlugin;
  dark: boolean;
  english: boolean;
  busy: boolean;
  remove?: () => Promise<void>;
  debug: PluginDebug;
  saveDebug: (next: PluginDebug) => void;
  update: (
    url: string | null,
    current: () => boolean,
  ) => Promise<InstalledPlugin | null>;
  onChanged: (notice: string, reload: boolean) => void;
};
type Sheet = 'delete' | 'choose' | 'address' | 'network';
export function PluginManagement({
  item,
  dark,
  english,
  busy,
  remove,
  debug,
  saveDebug,
  update,
  onChanged,
}: Props) {
  const c = useCalm(dark),
    t = (zh: string, en: string) => (english ? en : zh);
  const [sheet, setSheet] = useState<Sheet | null>(null),
    [draft, setDraft] = useState(''),
    [error, setError] = useState(''),
    [pending, setPending] = useState(false);
  const mounted = useRef(false),
    running = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const close = () => {
    setSheet(null);
    setDraft('');
    setError('');
  };
  const show = (mode: Sheet) => {
    setDraft(mode === 'address' ? debug.url : '');
    setError('');
    setSheet(mode);
  };
  const fail = (cause: unknown) =>
    setError(cause instanceof Error ? cause.message : String(cause));
  const configure = (next: PluginDebug) => {
    if (busy || running.current) return;
    try {
      saveDebug(next);
      close();
      onChanged(
        t('插件调试配置已更新', 'Plugin debug config updated'),
        (debug.enabled ? debug.url : '') !== (next.enabled ? next.url : ''),
      );
    } catch (e) {
      fail(e);
    }
  };
  const replace = async (url: string | null) => {
    if (running.current || busy) return;
    running.current = true;
    setPending(true);
    close();
    try {
      const result = await update(url, () => mounted.current);
      if (mounted.current && result)
        onChanged(t('更新成功', 'Update successful'), true);
    } catch (e) {
      if (mounted.current) fail(e);
    } finally {
      running.current = false;
      if (mounted.current) setPending(false);
    }
  };
  const [deleting, setDeleting] = useState(false);
  const erase = async () => {
    if (!remove || busy || running.current) return;
    running.current = true;
    setPending(true);
    setDeleting(true);
    close();
    try {
      await remove();
    } catch (e) {
      if (mounted.current) fail(e);
    } finally {
      running.current = false;
      if (mounted.current) {
        setPending(false);
        setDeleting(false);
      }
    }
  };
  const removeLabel = t('删除插件', 'Delete plugin');
  const submit = () => {
    if (sheet === 'address') configure({ ...debug, url: draft.trim() });
    else if (sheet === 'network') {
      if (!draft.trim()) {
        setError(t('URL 不能为空', 'URL cannot be empty'));
        return;
      }
      void replace(draft.trim());
    }
  };
  const base = {
    c,
    soft: c.accent + (dark ? '29' : '1C'),
    busy: busy || pending,
  };
  const control = (
    label: string,
    onPress: () => void,
    primary = false,
    danger = false,
  ) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={base.busy}
      style={({ pressed }) => ({
        paddingVertical: 12,
        paddingHorizontal: 14,
        borderRadius: 12,
        alignItems: 'center',
        backgroundColor: danger ? c.danger : primary ? c.accent : c.bg,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Text
        style={{
          fontWeight: '600',
          color: danger
            ? 'white'
            : primary
              ? dark
                ? '#101724'
                : '#fff'
              : c.text,
          fontSize: 15,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
  const problem = error ? (
    <Text accessibilityRole="alert" style={{ padding: 12, color: c.danger }}>
      {error}
    </Text>
  ) : null;
  const address = t('调试地址', 'Debug address');
  const network = t('从网络安装', 'Install from network');
  return (
    <>
      <Section title={t('插件管理', 'Plugin management')} c={c}>
        <Row
          {...base}
          symbol="version"
          readOnly
          title={t('版本', 'Version')}
          description={
            t('当前版本 ', 'Current version ') + (item.version.trim() || '-')
          }
          onPress={() => {}}
        />
        <Row
          {...base}
          symbol="update"
          title={t('更新', 'Update')}
          description={t(
            '通过网络 URL 或本地文件手动重装当前插件',
            'Manually reinstall this plugin from a network URL or local file',
          )}
          onPress={() => show('choose')}
        />
        <Row
          {...base}
          symbol="debug"
          title={t('调试模式', 'Debug mode')}
          description={
            debug.enabled ? t('已启用', 'Enabled') : t('已禁用', 'Disabled')
          }
          toggle={{
            value: debug.enabled,
            change: enabled => configure({ ...debug, enabled }),
          }}
          onPress={() => configure({ ...debug, enabled: !debug.enabled })}
        />
        {debug.enabled && (
          <Row
            {...base}
            symbol="link"
            title={address}
            description={debug.url || t('未设置', 'Not set')}
            onPress={() => show('address')}
          />
        )}
        {remove && (
          <View style={{ padding: 12, gap: 7 }}>
            {control(removeLabel, () => show('delete'), true, true)}
            <Text
              style={{
                paddingHorizontal: 4,
                color: c.secondary,
                lineHeight: 19,
                fontSize: 13,
              }}
            >
              {t(
                '彻底删除插件，并删除相关数据',
                'Delete plugin and related data permanently',
              )}
            </Text>
          </View>
        )}
        {pending && (
          <View style={{ flexDirection: 'row', gap: 10, padding: 14 }}>
            <ActivityIndicator color={c.accent} />
            <Text style={{ color: c.secondary }}>
              {deleting
                ? t('正在删除插件…', 'Deleting plugin…')
                : t('正在更新插件...', 'Updating plugin...')}
            </Text>
          </View>
        )}
        {!sheet && problem}
      </Section>
      {!!sheet && (
        <InTreeOverlay onRequestClose={close}>
          <KeyboardAvoidingView
            style={{
              flex: 1,
              padding: 24,
              justifyContent: 'center',
              alignItems: 'center',
              backgroundColor: '#0006',
            }}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            <Pressable
              style={{ position: 'absolute', inset: 0 }}
              accessibilityLabel={t('关闭', 'Close')}
              onPress={close}
            />
            <View
              style={{
                width: '100%',
                maxWidth: 440,
                borderRadius: 20,
                padding: 20,
                backgroundColor: c.surface,
                gap: 12,
              }}
            >
              <Text
                style={{
                  fontWeight: '600',
                  fontSize: 18,
                  color: c.text,
                  marginBottom: 4,
                }}
              >
                {sheet === 'delete'
                  ? removeLabel
                  : sheet === 'choose'
                    ? t('选择安装方式', 'Choose install method')
                    : sheet === 'address'
                      ? address
                      : network}
              </Text>
              {sheet === 'delete' ? (
                <Text style={{ color: c.secondary, lineHeight: 22 }}>
                  {item.name +
                    ' · ' +
                    t(
                      '确认删除该插件？将删除此插件的配置、下载、收藏和历史记录。',
                      'Delete this plugin and its settings, downloads, favorites and history?',
                    )}
                </Text>
              ) : sheet === 'choose' ? (
                <>
                  {control(network, () => show('network'), true)}
                  {control(
                    t('从本地安装', 'Install from local'),
                    () => void replace(null),
                  )}
                </>
              ) : (
                <TextInput
                  value={draft}
                  onChangeText={value => {
                    setDraft(value);
                    setError('');
                  }}
                  autoFocus
                  autoCorrect={false}
                  autoCapitalize="none"
                  keyboardType="url"
                  onSubmitEditing={submit}
                  placeholder={
                    sheet === 'address'
                      ? address
                      : t('请输入插件脚本 URL', 'Enter plugin script URL')
                  }
                  placeholderTextColor={c.hint}
                  style={{
                    paddingHorizontal: 12,
                    minHeight: 48,
                    color: c.text,
                    backgroundColor: c.bg,
                    borderRadius: 12,
                    fontSize: 15,
                  }}
                />
              )}
              {problem}
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  justifyContent: 'flex-end',
                  gap: 8,
                }}
              >
                {control(t('取消', 'Cancel'), close)}
                {sheet === 'delete'
                  ? control(
                      t('确认', 'Confirm'),
                      () => void erase(),
                      true,
                      true,
                    )
                  : sheet !== 'choose' &&
                    control(
                      sheet === 'address'
                        ? t('保存', 'Save')
                        : t('开始安装', 'Start install'),
                      submit,
                      true,
                    )}
              </View>
            </View>
          </KeyboardAvoidingView>
        </InTreeOverlay>
      )}
    </>
  );
}
