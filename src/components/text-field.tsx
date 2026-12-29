import { TextInput, type TextInputProps } from 'react-native';

import { space, type, useTheme } from '@/theme';

/** For names and links, so nothing corrects what you type. */
export function TextField({ invalid, ...props }: Omit<TextInputProps, 'style'> & { invalid: boolean }) {
  const { body, colors, radius } = useTheme();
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
        fontFamily: body.family,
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
