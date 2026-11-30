import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { colors } from '../theme';

export default function Button({ title, onPress, danger = false, busy = false, outline = false }) {
  return (
    <TouchableOpacity disabled={busy} onPress={onPress}
      style={[styles.button, danger && styles.danger, outline && styles.outline]}>
      {busy ? <ActivityIndicator color={outline ? colors.navy : colors.white} /> :
        <Text style={[styles.label, outline && styles.outlineLabel]}>{title}</Text>}
    </TouchableOpacity>
  );
}
const styles = StyleSheet.create({
  button: { backgroundColor: colors.navy, padding: 15, borderRadius: 13, alignItems: 'center', marginVertical: 6 },
  danger: { backgroundColor: colors.red },
  outline: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.navy },
  label: { color: colors.white, fontWeight: '700', fontSize: 15 },
  outlineLabel: { color: colors.navy }
});
