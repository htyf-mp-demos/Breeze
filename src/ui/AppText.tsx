import React, {
  createContext,
  forwardRef,
  useContext,
  useEffect,
  useSyncExternalStore,
} from 'react';
import {
  StyleSheet,
  Text as NativeText,
  TextInput as NativeInput,
  type TextStyle,
  type StyleProp,
  type TextInputProps,
  type TextProps,
} from 'react-native';
import {
  familyFor,
  type FontProfile,
  type Profiles,
} from '../settings/fontProfile';
const Context = createContext<Profiles>({});
export function FontProvider({
  fonts,
  children,
}: {
  fonts: FontProfile;
  children: React.ReactNode;
}) {
  const profiles = useSyncExternalStore(
    fonts.subscribe,
    fonts.snapshot,
    fonts.snapshot,
  );
  useEffect(() => {
    void fonts.init().catch(() => {});
  }, [fonts]);
  return <Context.Provider value={profiles}>{children}</Context.Provider>;
}
function useFont(style: StyleProp<TextStyle>) {
  const profiles = useContext(Context);
  if (!Object.keys(profiles).length) return style;
  const flat = StyleSheet.flatten(style);
  // Preserve explicit faces used by the reader's clock, page numbers and icons.
  if (flat?.fontFamily) return style;
  const fontFamily = familyFor(profiles, flat?.fontWeight);
  // Registered profiles already supply the chosen weight. Avoid synthesizing it twice.
  return fontFamily
    ? [style, { fontFamily, fontWeight: 'normal' as const }]
    : style;
}
export const Text = forwardRef<
  React.ComponentRef<typeof NativeText>,
  TextProps
>(function Text(props, ref) {
  const style = useFont(props.style);
  return <NativeText {...props} style={style} ref={ref} />;
});
export const TextInput = forwardRef<
  React.ComponentRef<typeof NativeInput>,
  TextInputProps
>(function TextInput(props, ref) {
  const style = useFont(props.style);
  return <NativeInput {...props} style={style} ref={ref} />;
});
