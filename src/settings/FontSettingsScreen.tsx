import React, {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '../ui/AppText';
import { useCalm } from '../ui/useCalm';
import { weights, labels, type Weight, type FontProfile } from './fontProfile';
import { Shell, SettingGroup } from './SettingsScreens';
import { SettingIcon, type SettingSymbol } from './SettingIcon';
export function FontSettingsScreen({
  notify,
  fonts,
  header,
  dark,
  english: en,
  focused,
  onBack,
}: {
  notify?: (text: string, failed: boolean) => void;
  fonts: FontProfile;
  header: (title: string, tools: React.ReactNode) => React.ReactNode;
  dark: boolean;
  english: boolean;
  focused: boolean;
  onBack: () => void;
}) {
  const c = useCalm(dark),
    profiles = useSyncExternalStore(
      fonts.subscribe,
      fonts.snapshot,
      fonts.snapshot,
    );
  const title = en ? 'Font Settings' : '字体设置';
  const [message, setInline] = useState<{ text: string; failed?: boolean }>(),
    [busy, setBusy] = useState(false);
  const locked = useRef(false);
  function setMessage(value: { text: string; failed?: boolean }) {
    if (notify) notify(value.text, !!value.failed);
    else setInline(value);
  }
  useEffect(() => {
    if (!message) return;
    const id = setTimeout(() => setInline(undefined), 2600);
    return () => clearTimeout(id);
  }, [message]);
  async function act(weight?: Weight, pick = false) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    try {
      if (pick && weight) {
        if (await fonts.choose(weight))
          setMessage({ text: en ? 'Saved' : '已保存' });
      } else {
        await fonts.clear(weight);
        setMessage({
          text: weight
            ? en
              ? 'Cleared'
              : '已清除'
            : en
              ? 'All cleared'
              : '已清空',
        });
      }
    } catch {
      setMessage({
        failed: true,
        text: en ? 'Font load failed' : '字体加载失败',
      });
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  function button(
    icon: SettingSymbol,
    label: string,
    work: () => void,
    selected = false,
  ) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        disabled={busy}
        onPress={work}
        hitSlop={4}
        style={({ pressed }) => ({
          width: 34,
          height: 34,
          borderRadius: 11,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor:
            selected || pressed ? c.accent + '1C' : 'transparent',
          opacity: busy ? 0.45 : 1,
        })}
      >
        <SettingIcon name={icon} color={selected ? c.accent : c.secondary} />
      </Pressable>
    );
  }
  return (
    <Shell
      title={title}
      focused={focused}
      dark={dark}
      onBack={onBack}
      header={name =>
        header(
          name,
          button('restart', en ? 'Clear' : '清空', () => act()),
        )
      }
    >
      <View
        style={{
          marginHorizontal: 16,
          marginTop: 16,
          padding: 14,
          borderRadius: 14,
          backgroundColor: c.accent + '16',
        }}
      >
        <Text
          accessibilityLiveRegion="polite"
          style={{ color: message?.failed ? c.danger : c.accent, fontSize: 14 }}
        >
          {message?.text ??
            (en
              ? 'Select font files for each weight.'
              : '按字重分别选择字体文件。')}
        </Text>
      </View>
      <SettingGroup title={title} dark={dark} icon="font">
        {weights.map((weight, i) => {
          const face = profiles[weight];
          return (
            <View
              key={weight}
              style={{
                padding: 12,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <View style={{ width: 52, alignItems: 'center' }}>
                <Text
                  style={{
                    backgroundColor: c.accent + '18',
                    color: c.accent,
                    fontSize: 12,
                    fontWeight: '600',
                    borderRadius: 8,
                    padding: 5,
                  }}
                >
                  w{weight}
                </Text>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <View
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                >
                  <Text
                    numberOfLines={1}
                    style={{
                      flex: 1,
                      color: c.text,
                      fontSize: 15,
                      fontWeight: '600',
                    }}
                  >
                    {face?.name ?? (en ? 'No file selected' : '未选择文件')}
                  </Text>
                  <Text style={{ fontSize: 11, color: c.hint }}>
                    {labels[i]}
                  </Text>
                </View>
                <Text
                  numberOfLines={1}
                  style={{ fontSize: 16, color: c.text, fontWeight: weight }}
                >
                  Innovation in China 中国智造，慧及全球 0123456789
                </Text>
                {face && (
                  <Text
                    numberOfLines={1}
                    style={{ fontSize: 11, color: c.hint }}
                  >
                    {face.path}
                  </Text>
                )}
              </View>
              {face &&
                button('close', (en ? 'Clear' : '清除') + ' w' + weight, () =>
                  act(weight),
                )}
              {button(
                'folder',
                (en ? 'Select File' : '选择文件') + ' w' + weight,
                () => act(weight, true),
                !!face,
              )}
            </View>
          );
        })}
      </SettingGroup>
    </Shell>
  );
}
