
import React, { useEffect, useState } from 'react';
import { Modal, View, Text, StyleSheet, Vibration } from 'react-native';
import Button from './Button';
import { colors } from '../theme';

export default function CountdownModal({
  visible,
  seconds = 10,
  title = 'Emergency Alert',
  subtitle = 'Review the countdown and confirm when you need emergency assistance.',
  details = [],
  sending = false,
  onCancel,
  onConfirm,
}) {
  const [remaining, setRemaining] = useState(seconds);

  useEffect(() => {
    if (!visible) {
      setRemaining(seconds);
      return;
    }

    setRemaining(seconds);
    Vibration.vibrate(300);

    const interval = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }

        Vibration.vibrate(150);
        return prev - 1;
      });
    }, 1000);

    return () => {
      clearInterval(interval);
      Vibration.cancel();
    };
  }, [visible, seconds]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={styles.backdrop}>
        <View style={styles.box}>
          <Text style={styles.badge}>EMERGENCY COUNTDOWN</Text>

          <Text style={styles.title}>{title}</Text>

          <Text style={styles.subtitle}>{subtitle}</Text>

          <Text style={styles.timer}>{remaining}s</Text>

          {remaining === 0 && (
            <Text style={styles.ready}>
              Countdown complete. Tap Send SOS Now to confirm.
            </Text>
          )}

          {details.length > 0 && (
            <View style={styles.detailsBox}>
              {details.map((item, idx) => (
                <Text key={idx} style={styles.detailText}>
                  • {item}
                </Text>
              ))}
            </View>
          )}

          <View style={styles.actions}>
            <Button
              title={sending ? 'Sending SOS...' : 'Send SOS Now'}
              danger
              busy={sending}
              onPress={() => !sending && onConfirm && onConfirm()}
            />

            <View style={{ height: 10 }} />

            <Button
              title="Cancel (I'm Safe)"
              outline
              onPress={() => !sending && onCancel && onCancel()}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 15, 28, 0.72)',
    justifyContent: 'center',
    padding: 20,
  },
  box: {
    backgroundColor: colors.white,
    borderRadius: 18,
    padding: 22,
    borderWidth: 2,
    borderColor: colors.red,
  },
  badge: {
    color: colors.red,
    fontWeight: '800',
    fontSize: 12,
    letterSpacing: 1,
  },
  title: {
    color: colors.navy,
    fontSize: 22,
    fontWeight: '800',
    marginTop: 6,
  },
  subtitle: {
    color: colors.muted,
    marginTop: 6,
    lineHeight: 20,
  },
  timer: {
    color: colors.red,
    fontSize: 48,
    fontWeight: '900',
    textAlign: 'center',
    marginVertical: 16,
  },
  ready: {
    color: colors.red,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 12,
  },
  detailsBox: {
    backgroundColor: colors.pale,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  detailText: {
    color: colors.text,
    fontSize: 13,
    marginBottom: 4,
  },
  actions: {
    marginTop: 4,
  },
});
