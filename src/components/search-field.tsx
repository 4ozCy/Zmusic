import { useRef, type ComponentRef } from 'react';
import { TextInput } from 'react-native';

import { Glass } from '@/components/glass';
import { Icon } from '@/components/icon';
import { IconButton } from '@/components/icon-button';
import { space, type, useTheme } from '@/theme';

type Props = { label: string; placeholder: string; value: string; onChange: (text: string) => void };

export function SearchField({ label, placeholder, value, onChange }: Props) {
  const { body, colors, radius } = useTheme();
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  return (
    <Glass
      cornerRadius={radius.key}
      style={{ flexDirection: 'row', alignItems: 'center', margin: space.lg, paddingLeft: space.edge, paddingRight: space.xs }}
    >
      <Icon name="search" color="secondary" />
      <TextInput
        ref={input}
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.secondary}
        accessibilityLabel={label}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        cursorColor={colors.accent}
        selectionColor={colors.accent}
        style={{ ...type.body, lineHeight: undefined, fontFamily: body.family, color: colors.text, flex: 1, minHeight: 56, paddingHorizontal: space.md }}
      />
      {value !== '' && (
        <IconButton
          icon="close"
          label="Clear search"
          color="secondary"
          onPress={() => {
            onChange('');
            input.current?.focus();
          }}
        />
      )}
    </Glass>
  );
}
