import {useCalm} from '../ui/useCalm';
import { registerDetailOwner } from './pluginDetail';
import { PluginAccountCard } from './PluginAccountCard';
import type { ComicPluginRuntime } from './unifiedComicPlugin';
import React, { useState, useRef } from 'react';
import { Text, TextInput } from '../ui/AppText';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import messages from '../ui/infoMessages.json';
import { InTreeOverlay } from '../ui/InTreeOverlay';
import {
  multiChoiceValues,
  type PluginSettingField as Field,
  type PluginSettings,
} from './pluginSettings';

type Palette = ReturnType<typeof useCalm>;
const paths = {
  version: 'M3 3h9l9 9-9 9-9-9zM8 7a1 1 0 1 0 0 2 1 1 0 0 0 0-2',
  update: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  debug:
    'M7 8h10v7a5 5 0 0 1-10 0zM9 8V5h6v3M7 3l2 2m8-2-2 2M4 9h3m10 0h3M3 13h4m10 0h4M4 18l3-1m10 0 3 1M12 12v4',
  link: 'M10 14l4-4M7 11l-2 2a4 4 0 0 0 6 6l3-3M10 8l3-3a4 4 0 0 1 6 6l-2 2',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v1',
  choice:
    'M3 6h10M17 6h4M3 12h4M11 12h10M3 18h10M17 18h4M15 4v4M9 10v4M15 16v4',
  multi: 'M3 6l2 2 4-5M3 16l2 2 4-5M12 6h9M12 16h9',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
  text: 'M4 16L16 4l4 4L8 20H4zM13 7l4 4',
  play: 'M7 4v16l13-8z',
  arrow: 'M9 6l6 6-6 6',
  check: 'M4 12l5 5L20 6',
  switchOn:
    'M7 6h10a6 6 0 0 1 0 12H7A6 6 0 0 1 7 6ZM17 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4',
  switchOff:
    'M7 6h10a6 6 0 0 1 0 12H7A6 6 0 0 1 7 6ZM7 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4',
};
function Icon({
  name,
  color,
  size = 21,
}: {
  name: keyof typeof paths;
  color: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        fill={name === 'play' ? color : 'none'}
        stroke={color}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.8}
        d={paths[name]}
      />
    </Svg>
  );
}
function choice(field: Field) {
  return field.kind === 'select' || field.kind === 'choice';
}
function icon(field: Field, value: unknown) {
  if (field.kind === 'switch') return value === true ? 'switchOn' : 'switchOff';
  if (choice(field)) return 'choice';
  if (field.kind === 'multiChoice') return 'multi';
  return field.kind === 'password' ? 'lock' : 'text';
}
function subtitle(field: Field, value: unknown, en: boolean) {
  const text = String(value ?? ''),
    empty = en ? 'Not selected' : '未选择';
  if (field.kind === 'switch') {
    const labels = messages[en ? 'en_US' : 'zh_CN'].switchLabel;
    return value === true ? labels.enabled : labels.disabled;
  }
  if (choice(field)) {
    const label =
      field.options.find(
        option => value != null && String(option.value) === text,
      )?.label ?? text;
    return label.trim() ? label : empty;
  }
  if (field.kind === 'multiChoice') {
    const count = multiChoiceValues(value).length;
    return count
      ? en
        ? count + ' selected'
        : '已选择 ' + count + ' 项'
      : empty;
  }
  if (field.kind === 'password' && text)
    return '*'.repeat(Math.min(24, Math.max(6, text.length)));
  return text;
}
export function Section({
  title,
  c,
  children,
}: {
  title: string;
  c: Palette;
  children: React.ReactNode;
}) {
  const rows = React.Children.toArray(children);
  if (!rows.length && !title.trim()) return null;
  return (
    <View style={{ gap: 8 }}>
      {!!title.trim() && (
        <Text
          accessibilityRole="header"
          style={{
            marginTop: 12,
            paddingHorizontal: 4,
            fontWeight: '600',
            color: c.secondary,
            fontSize: 14,
          }}
        >
          {title.trim()}
        </Text>
      )}
      {!!rows.length && (
        <View
          style={{
            backgroundColor: c.surface,
            borderRadius: 18,
            borderWidth: 1,
            borderColor: c.border,
            shadowColor: '#000',
            shadowOpacity: 0.06,
            shadowRadius: 5,
            shadowOffset: { width: 0, height: 2 },
            elevation: 1,
          }}
        >
          {rows.map((row, i) => (
            <React.Fragment key={React.isValidElement(row) ? row.key : i}>
              {i > 0 && (
                <View
                  style={{
                    height: 1,
                    marginLeft: 61,
                    marginRight: 14,
                    backgroundColor: c.border,
                  }}
                />
              )}
              {row}
            </React.Fragment>
          ))}
        </View>
      )}
    </View>
  );
}
export function Row({
  title,
  description,
  symbol,
  c,
  soft,
  busy,
  onPress,
  readOnly = false,
  toggle,
}: {
  title: string;
  description: string;
  symbol: keyof typeof paths;
  c: Palette;
  soft: string;
  busy: boolean;
  onPress: () => void;
  readOnly?: boolean;
  toggle?: { value: boolean; change: (next: boolean) => void };
}) {
  const content = (
    <>
      <View
        accessible={false}
        style={{
          width: 36,
          height: 36,
          borderRadius: 11,
          backgroundColor: soft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon color={c.accent} name={symbol} />
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={{ fontWeight: '500', fontSize: 16, color: c.text }}>
          {title}
        </Text>
        {!!description && (
          <Text numberOfLines={2} style={{ fontSize: 14, color: c.secondary }}>
            {description}
          </Text>
        )}
      </View>
      {toggle ? (
        <Switch
          accessibilityLabel={title}
          disabled={busy}
          value={toggle.value}
          onValueChange={toggle.change}
          trackColor={{ true: c.accent, false: c.hint }}
        />
      ) : (
        !readOnly && <Icon name="arrow" size={18} color={c.hint} />
      )}
    </>
  );
  return (
    <Pressable
      accessible={!toggle}
      accessibilityRole={readOnly ? 'text' : toggle ? undefined : 'button'}
      accessibilityLabel={toggle ? undefined : title}
      accessibilityValue={toggle ? undefined : { text: description }}
      disabled={busy || readOnly}
      onPress={readOnly ? undefined : onPress}
      style={({ pressed }) => ({
        paddingHorizontal: 14,
        paddingVertical: 14,
        minHeight: 66,
        borderRadius: 16,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 11,
        backgroundColor: pressed ? soft : 'transparent',
        opacity: busy ? 0.6 : 1,
      })}
    >
      {content}
    </Pressable>
  );
}
function Editor({
  field,
  value,
  c,
  soft,
  en,
  cancel,
  commit,
  busy,
}: {
  field: Field;
  value: unknown;
  c: Palette;
  soft: string;
  en: boolean;
  cancel: () => void;
  commit: (next: unknown) => void;
  busy: boolean;
}) {
  const [draft, setDraft] = useState(String(value ?? ''));
  const [selected, setSelected] = useState(
    () => new Set(multiChoiceValues(value)),
  );
  const { height } = useWindowDimensions();
  const multi = field.kind === 'multiChoice',
    single = choice(field);
  const finished = useRef(false);
  function save(next: unknown) {
    if (finished.current || busy) return;
    finished.current = true;
    if (single && value != null && String(next) === String(value)) {
      cancel();
      return;
    }
    commit(next);
  }
  const saveText = en ? 'Save' : '保存',
    cancelText = en ? 'Cancel' : '取消';
  return (
    <InTreeOverlay onRequestClose={cancel}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20,
        }}
      >
        <Pressable
          accessible={false}
          onPress={cancel}
          style={{ position: 'absolute', inset: 0, backgroundColor: '#0007' }}
        />
        <View
          style={{
            width: '100%',
            maxWidth: 460,
            maxHeight: '95%',
            backgroundColor: c.surface,
            borderRadius: 22,
            padding: 18,
            gap: 14,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Icon name={icon(field, value)} color={c.accent} />
            <Text
              accessibilityRole="header"
              numberOfLines={2}
              style={{
                flex: 1,
                fontWeight: '600',
                color: c.text,
                fontSize: 18,
              }}
            >
              {field.label}
            </Text>
          </View>
          {single || multi ? (
            <ScrollView
              style={{
                flexShrink: 1,
                ...(single
                  ? { maxHeight: 320 }
                  : { height: Math.min(420, height * 0.55) }),
              }}
              keyboardShouldPersistTaps="handled"
            >
              {field.options.map((option, i) => {
                const key = String(option.value),
                  checked = multi
                    ? selected.has(key)
                    : value != null && key === String(value);
                return (
                  <Pressable
                    key={i}
                    accessibilityRole={multi ? 'checkbox' : 'radio'}
                    accessibilityState={{ checked, disabled: busy }}
                    accessibilityLabel={option.label}
                    disabled={busy}
                    onPress={() => {
                      if (single) {
                        save(option.value);
                        return;
                      }
                      setSelected(old => {
                        const next = new Set(old);
                        if (next.has(key)) next.delete(key);
                        else next.add(key);
                        return next;
                      });
                    }}
                    style={{
                      backgroundColor: checked ? soft : 'transparent',
                      minHeight: 50,
                      borderRadius: 12,
                      padding: 12,
                      marginBottom: 2,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 10,
                    }}
                  >
                    <Text
                      style={{
                        flex: 1,
                        color: checked ? c.accent : c.text,
                        fontSize: 15,
                      }}
                    >
                      {option.label}
                    </Text>
                    {multi ? (
                      <View
                        style={{
                          width: 21,
                          height: 21,
                          borderRadius: 6,
                          borderWidth: 1.5,
                          borderColor: checked ? c.accent : c.hint,
                          backgroundColor: checked ? c.accent : 'transparent',
                        }}
                      >
                        {checked && (
                          <Icon name="check" size={18} color={c.surface} />
                        )}
                      </View>
                    ) : (
                      checked && <Icon name="check" color={c.accent} />
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : (
            <TextInput
              accessibilityLabel={field.label}
              placeholder={field.label}
              placeholderTextColor={c.hint}
              autoCapitalize="none"
              autoCorrect={false}
              autoFocus
              editable={!busy}
              secureTextEntry={field.kind === 'password'}
              value={draft}
              onChangeText={setDraft}
              onSubmitEditing={e => save(e.nativeEvent.text)}
              style={{
                color: c.text,
                backgroundColor: c.bg,
                borderWidth: 1,
                borderColor: c.border,
                borderRadius: 14,
                minHeight: 48,
                paddingHorizontal: 14,
                fontSize: 16,
              }}
            />
          )}
          {!single && (
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'flex-end',
                gap: 8,
              }}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={cancelText}
                onPress={cancel}
                style={{ padding: 13 }}
              >
                <Text style={{ color: c.secondary, fontWeight: '500' }}>
                  {cancelText}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={saveText}
                disabled={busy}
                onPress={() => save(multi ? [...selected] : draft)}
                style={{
                  paddingHorizontal: 20,
                  minHeight: 44,
                  justifyContent: 'center',
                  borderRadius: 13,
                  backgroundColor: c.accent,
                }}
              >
                <Text style={{ color: c.surface, fontWeight: '600' }}>
                  {saveText}
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </InTreeOverlay>
  );
}
export function PluginSettingsView({
  settings,
  plugin,
  management,
  onDetail,
  onLogin,
  busy,
  onCommit,
  onAction,
  dark = false,
  locale = 'zh_CN',
}: {
  locale?: keyof typeof messages;
  settings: PluginSettings;
  plugin?: ComicPluginRuntime;
  onLogin?: () => void;
  management?: React.ReactNode;
  onDetail?: (key: string) => void;
  busy: boolean;
  onCommit: (field: Field, value: unknown) => void;
  onAction: (path: string) => void;
  dark?: boolean;
}) {
  const owner = React.useId();
  React.useLayoutEffect(() => {
    if (plugin && settings.canShowDetail)
      return registerDetailOwner(owner, plugin);
  }, [owner, plugin, settings.canShowDetail]);
  const [active, setActive] = useState<Field | null>(null);
  const c = useCalm(dark),
    soft = c.accent + (dark ? '29' : '1C'),
    en = locale === 'en_US';
  const close = () => setActive(null);
  return (
    <>
      <ScrollView
        style={{ flex: 1, backgroundColor: c.bg }}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 4,
          paddingBottom: 28,
          gap: 2,
        }}
      >
        {settings.account && plugin && onLogin && (
          <PluginAccountCard
            account={settings.account}
            plugin={plugin}
            busy={busy}
            onLogin={onLogin}
            dark={dark}
            english={en}
          />
        )}
        {settings.sections.map((section, i) => (
          <Section key={i} title={section.title} c={c}>
            {section.fields.map((field, n) => {
              const value = settings.values[field.key],
                isSwitch = field.kind === 'switch';
              return (
                <Row
                  key={field.key + '-' + n}
                  title={field.label}
                  description={subtitle(field, value, en)}
                  symbol={icon(field, value)}
                  c={c}
                  soft={soft}
                  busy={busy}
                  toggle={
                    isSwitch
                      ? {
                          value: value === true,
                          change: next => onCommit(field, next),
                        }
                      : undefined
                  }
                  onPress={() =>
                    isSwitch
                      ? onCommit(field, value !== true)
                      : setActive(field)
                  }
                />
              );
            })}
          </Section>
        ))}
        {!!settings.actions.length && (
          <Section title={en ? 'Operations' : '操作'} c={c}>
            {settings.actions.map((action, i) => (
              <Row
                key={i}
                title={action.label}
                description={action.fnPath}
                symbol="play"
                c={c}
                soft={soft}
                busy={busy || !action.fnPath}
                onPress={() => onAction(action.fnPath)}
              />
            ))}
          </Section>
        )}
        {settings.canShowDetail && plugin && onDetail && (
          <Section title={en ? 'Plugin detail' : '插件详情'} c={c}>
            <Row
              title={
                en ? 'View description and homepage' : '查看插件介绍与主页'
              }
              description=""
              symbol="info"
              c={c}
              soft={soft}
              busy={busy}
              onPress={() => onDetail(owner)}
            />
          </Section>
        )}
        {management}
        {!management &&
          !settings.canShowDetail &&
          !settings.sections.length &&
          !settings.actions.length &&
          !settings.account?.canShowUserInfo &&
          !settings.account?.loginSupported && (
            <Text style={{ padding: 16, color: c.secondary }}>
              {en ? 'No plugin settings' : '暂无图源设置'}
            </Text>
          )}
      </ScrollView>
      {active && (
        <Editor
          field={active}
          value={settings.values[active.key]}
          c={c}
          soft={soft}
          en={en}
          busy={busy}
          cancel={close}
          commit={next => {
            close();
            onCommit(active, next);
          }}
        />
      )}
    </>
  );
}
