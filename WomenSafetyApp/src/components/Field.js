import React from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { colors } from '../theme';

export default function Field({ label, ...props }) {
  return <View style={styles.wrap}>
    <Text style={styles.label}>{label}</Text>
    <TextInput placeholderTextColor="#98A5B3" style={styles.input} autoCapitalize="none" {...props} />
  </View>;
}
const styles = StyleSheet.create({
  wrap: { marginBottom: 12 },
  label: { color: colors.text, fontWeight: '600', marginBottom: 6 },
  input: { borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, borderRadius: 11, padding: 13, color: colors.text }
});
