import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { colors } from '../theme';

export default function Button({
  title,
  onPress,
  danger = false,
  busy = false,
  outline = false,
  disabled = false,
}) {
  return (
    <TouchableOpacity
      disabled={busy || disabled}
      onPress={onPress}
      activeOpacity={0.82}
      style={[
        styles.button,
        danger && styles.danger,
        outline && styles.outline,
        (busy || disabled) && styles.disabled,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={outline ? colors.gold : colors.white} />
      ) : (
        <Text style={[styles.label, outline && styles.outlineLabel]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: colors.navy,
    paddingVertical: 15,
    paddingHorizontal: 18,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 6,
    borderWidth: 1,
    borderColor: colors.navy,
  },
  danger: { backgroundColor: colors.red, borderColor: colors.red },
  outline: { backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.gold },
  disabled: { opacity: 0.55 },
  label: { color: colors.white, fontWeight: '700', fontSize: 15 },
  outlineLabel: { color: colors.mutedGold },
});
