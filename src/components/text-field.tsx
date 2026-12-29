import { TextInput, type TextInputProps } from 'react-native';

import { fontFamily, radius, space, type, useTheme } from '@/theme';

/** For names and links, so nothing corrects what you type. */
export function TextField({ invalid, ...props }: Omit<TextInputProps, 'style'> & { invalid: boolean }) {
  const { colors } = useTheme();
  return (
    <TextInput
      autoCorrect={false}
      placeholderTextColor={colors.secondary}
      cursorColor={colors.accent}
      selectionColor={colors.accent}
      {...props}
      style={{
        ...type.heading,
        lineHeight: undefined,
        fontFamily,
        color: colors.text,
        padding: space.lg,
        borderRadius: radius.md,
        borderWidth: 1,
        borderColor: invalid ? colors.danger : colors.line,
        backgroundColor: colors.pressed,
      }}
    />
  );
}
