import { createContext, use, useEffect, useState } from 'react';
import { Keyboard, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GlassSource } from 'zmusic-engine';

import { Aura } from '@/components/aura';
import { space } from '@/theme';

const DockHeight = createContext(0);

/** The padding that lets the last row of a list clear the dock, the keyboard or the edge of the screen. */
export function useBottomSpace(): number {
  return Math.max(use(DockHeight), useSafeAreaInsets().bottom) + space.lg;
}

type Props = { dock?: React.ReactNode; children: React.ReactNode };

/** A screen with its background, and glass controls that float over the bottom of it. */
export function Docked({ dock, children }: Props) {
  const insets = useSafeAreaInsets();
  const [height, setHeight] = useState(0);
  const keyboard = useKeyboardHeight();
  return (
    <>
      <GlassSource style={{ flex: 1 }}>
        <Aura />
        <DockHeight value={keyboard ? keyboard + insets.bottom : height}>{children}</DockHeight>
      </GlassSource>
      <View
        pointerEvents="box-none"
        onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
        style={{
          position: 'absolute',
          // The keyboard needs the room.
          display: keyboard ? 'none' : 'flex',
          left: insets.left,
          right: insets.right,
          bottom: 0,
          paddingHorizontal: space.md,
          paddingBottom: Math.max(insets.bottom, space.md),
        }}
      >
        {dock}
      </View>
    </>
  );
}

/** 0 while the keyboard is away. Android doesn't shrink an edge-to-edge screen for it. */
function useKeyboardHeight(): number {
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', (event) => setHeight(event.endCoordinates.height));
    const hidden = Keyboard.addListener('keyboardDidHide', () => setHeight(0));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
  return height;
}
