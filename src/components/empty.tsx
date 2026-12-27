import { View } from 'react-native';

import { Text } from '@/components/text';
import { space } from '@/theme';

/** What a screen says when it has nothing to list. `children` is the way out, if there is one. */
export function Empty({ title, body, children }: { title: string; body?: string; children?: React.ReactNode }) {
  return (
    <View style={{ paddingHorizontal: space.edge, paddingVertical: space.xxl, gap: space.md, alignItems: 'flex-start' }}>
      <Text variant="title">{title}</Text>
      {body && <Text color="secondary">{body}</Text>}
      {children && <View style={{ paddingTop: space.sm }}>{children}</View>}
    </View>
  );
}
