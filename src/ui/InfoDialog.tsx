import {useCalm} from './useCalm';
import React, { useState } from 'react';
import { Text } from './AppText';
import { Pressable, ScrollView, View } from 'react-native';
import { InTreeOverlay } from './InTreeOverlay';
import messages from './infoMessages.json';

/** 页内滚动正文，关闭按钮始终位于安全区域内。 */
export function InfoDialog({
  title,
  close,
  dark,
  onClose,
  children,
}: {
  title: string;
  close: string;
  dark: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const c = useCalm(dark);
  return (
    <InTreeOverlay visible onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20,
        }}
      >
        <Pressable
          accessible={false}
          onPress={onClose}
          style={{ position: 'absolute', inset: 0, backgroundColor: '#0007' }}
        />
        <View
          style={{
            backgroundColor: c.surface,
            width: '100%',
            maxWidth: 560,
            maxHeight: '85%',
            borderRadius: 22,
            padding: 20,
            gap: 12,
          }}
        >
          <Text
            accessibilityRole="header"
            style={{ color: c.text, fontSize: 18, fontWeight: '700' }}
          >
            {title}
          </Text>
          <ScrollView
            style={{ flexShrink: 1 }}
            contentContainerStyle={{ gap: 8, paddingBottom: 16 }}
          >
            {children}
          </ScrollView>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={close}
            onPress={onClose}
            style={{
              borderRadius: 16,
              backgroundColor: c.accent,
              minHeight: 44,
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <Text
              style={{ color: c.accentFg, fontWeight: '600' }}
            >
              {close}
            </Text>
          </Pressable>
        </View>
      </View>
    </InTreeOverlay>
  );
}

/** 原版 FAQ 与配置草稿隔离，弹窗关闭时保留表单。 */
export function SyncFaq({
  dark,
  locale = 'zh_CN',
}: {
  dark: boolean;
  locale?: keyof typeof messages;
}) {
  const [open, setOpen] = useState(false),
    t = messages[locale],
    c = useCalm(dark);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.faq}
        onPress={() => setOpen(true)}
        style={{
          alignSelf: 'center',
          minHeight: 44,
          paddingHorizontal: 16,
          justifyContent: 'center',
        }}
      >
        <Text style={{ color: c.accent }}>ⓘ {t.faq}</Text>
      </Pressable>
      {open && (
        <InfoDialog
          title={t.faq}
          close={t.close}
          dark={dark}
          onClose={() => setOpen(false)}
        >
          {t.faqMarkdown
            .split('\n')
            .filter(Boolean)
            .map((line, i) =>
              line.startsWith('### ') ? (
                <Text
                  key={i}
                  style={{
                    fontSize: 16,
                    fontWeight: '600',
                    color: c.text,
                    marginTop: 8,
                  }}
                >
                  {line.slice(4)}
                </Text>
              ) : (
                <Text
                  key={i}
                  style={{ fontSize: 14, lineHeight: 21, color: c.secondary }}
                >
                  {line.replace(/^- /, '• ').replace(/`/g, '')}
                </Text>
              ),
            )}
        </InfoDialog>
      )}
    </>
  );
}
