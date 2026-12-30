import React from 'react';
import { Text } from './AppText';
import type { calm } from './breezeInfo';
type Colors = ReturnType<typeof calm>;
type Launch = (url: string) => void;
/** 以原生文本呈现版本说明，远端 Markdown 不作为 HTML 或脚本执行。 */
export function Notes({
  body,
  c,
  launch,
}: {
  body: string;
  c: Colors;
  launch: Launch;
}) {
  return (
    <>
      {body.split(/\r?\n/).map((line, i) => {
        const heading = /^#{1,6} /.test(line);
        return (
          <Text
            key={i}
            style={{
              color: c.text,
              fontSize: heading ? 17 : 14,
              fontWeight: heading ? '600' : '400',
              lineHeight: 21,
            }}
          >
            {line
              .replace(/^#{1,6} /, '')
              .replace(/^[-*] /, '• ')
              .split(
                /(\[[^\]]+\]\(https?:\/\/[^)]+\)|\*\*[^*]+\*\*|`[^`]+`|https?:\/\/[^\s]+)/g,
              )
              .map((part, k) => {
                const link = part.match(/^\[([^\]]+)\]\((.+)\)$/);
                if (link || /^https?:/.test(part))
                  return (
                    <Text
                      key={k}
                      accessibilityRole="link"
                      onPress={() => launch(link?.[2] ?? part)}
                      style={{ color: c.accent }}
                    >
                      {link?.[1] ?? part}
                    </Text>
                  );
                if (part.startsWith('**'))
                  return (
                    <Text key={k} style={{ fontWeight: '700' }}>
                      {part.slice(2, -2)}
                    </Text>
                  );
                if (part.startsWith('`'))
                  return (
                    <Text key={k} style={{ backgroundColor: c.bg }}>
                      {part.slice(1, -1)}
                    </Text>
                  );
                return part;
              })}
          </Text>
        );
      })}
    </>
  );
}
