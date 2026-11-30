import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Linking,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { apiRequest } from '../services/api';
import Button from '../components/Button';
import { colors } from '../theme';

function formatTimestamp(iso) {
  if (!iso) return 'Unknown time';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString();
}

export default function DashboardScreen({ navigation }) {
  const [events, setEvents] = useState([]);
  const [contactCount, setContactCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      const [eventsRes, contactsRes] = await Promise.all([
        apiRequest('/events'),
        apiRequest('/contacts'),
      ]);

      const eventList = Array.isArray(eventsRes)
        ? eventsRes
        : (eventsRes.events || []);
      const contactList = Array.isArray(contactsRes)
        ? contactsRes
        : (contactsRes.contacts || []);

      setEvents(eventList);
      setContactCount(contactList.length);
    } catch (e) {
      Alert.alert('Could not load dashboard', e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDashboard(false);
    }, [loadDashboard])
  );

  const totalAlerts = events.length;
  const autoCount = events.filter(
    (ev) => ev.type === 'MCED' || ev.details?.triggerType === 'AUTO_DETECTION'
  ).length;
  const manualCount = totalAlerts - autoCount;

  function openMap(location) {
    if (
      !location ||
      typeof location.latitude !== 'number' ||
      typeof location.longitude !== 'number'
    ) {
      return;
    }
    const url = `https://maps.google.com/?q=${location.latitude},${location.longitude}`;
    Linking.openURL(url).catch(() =>
      Alert.alert('Unable to open maps', 'Could not launch the map application.')
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.page}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => loadDashboard(true)} />
      }
    >
      <Text style={styles.heading}>Safety Dashboard</Text>
      <Text style={styles.subtitle}>
        Overview of your emergency readiness and recorded SOS / MCED alerts.
      </Text>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{totalAlerts}</Text>
          <Text style={styles.statLabel}>Total Alerts</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statValue, { color: colors.red }]}>{autoCount}</Text>
          <Text style={styles.statLabel}>Auto-Detected</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{contactCount}</Text>
          <Text style={styles.statLabel}>Contacts</Text>
        </View>
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>System Readiness</Text>
        <Text style={styles.summaryLine}>
          • Emergency Contacts: {contactCount > 0 ? `${contactCount} configured` : 'None added yet'}
        </Text>
        <Text style={styles.summaryLine}>
          • Manual SOS Alerts: {manualCount}   |   Auto-Detection Alerts: {autoCount}
        </Text>
        <View style={styles.quickRow}>
          <View style={{ flex: 1 }}>
            <Button title="Open MCED" outline onPress={() => navigation.navigate('MCED')} />
          </View>
          <View style={{ width: 10 }} />
          <View style={{ flex: 1 }}>
            <Button title="Contacts" outline onPress={() => navigation.navigate('Contacts')} />
          </View>
        </View>
      </View>

      <Text style={styles.section}>Alert History</Text>

      {loading ? (
        <Text style={styles.empty}>Loading event history...</Text>
      ) : events.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No alerts recorded yet</Text>
          <Text style={styles.empty}>
            Manual SOS alerts and MCED auto-detections will appear here with timestamps and locations.
          </Text>
        </View>
      ) : (
        events.map((item, idx) => {
          const isAuto =
            item.type === 'MCED' || item.details?.triggerType === 'AUTO_DETECTION';
          const hasLocation =
            item.location &&
            typeof item.location.latitude === 'number' &&
            typeof item.location.longitude === 'number';

          return (
            <View key={item._id || item.id || String(idx)} style={styles.eventCard}>
              <View style={styles.eventHeader}>
                <Text style={[styles.badge, isAuto ? styles.badgeAuto : styles.badgeManual]}>
                  {isAuto ? 'AUTO-DETECTION' : 'MANUAL SOS'}
                </Text>
                <Text style={styles.time}>{formatTimestamp(item.createdAt)}</Text>
              </View>

              <Text style={styles.eventMessage}>
                {item.message || 'Emergency SOS alert'}
              </Text>

              {typeof item.details?.riskScore === 'number' && (
                <Text style={styles.meta}>
                  Risk Score: {item.details.riskScore}/100
                  {item.details.activity ? `  •  Activity: ${item.details.activity}` : ''}
                </Text>
              )}

              {hasLocation ? (
                <TouchableOpacity onPress={() => openMap(item.location)}>
                  <Text style={styles.mapLink}>
                    Location: {item.location.latitude.toFixed(5)}, {item.location.longitude.toFixed(5)} (Open in Maps)
                  </Text>
                </TouchableOpacity>
              ) : (
                <Text style={styles.meta}>Location: Not captured</Text>
              )}
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, backgroundColor: colors.pale, flexGrow: 1 },
  heading: { fontSize: 24, color: colors.navy, fontWeight: '800' },
  subtitle: { color: colors.muted, marginTop: 4, marginBottom: 16, lineHeight: 20 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 },
  statCard: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  statValue: { fontSize: 24, fontWeight: '800', color: colors.navy },
  statLabel: { fontSize: 12, color: colors.muted, marginTop: 4, fontWeight: '600' },
  summaryCard: {
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 16,
    marginBottom: 18,
  },
  summaryTitle: { color: colors.navy, fontSize: 16, fontWeight: '700', marginBottom: 6 },
  summaryLine: { color: colors.text, fontSize: 13, marginTop: 4 },
  quickRow: { flexDirection: 'row', marginTop: 12 },
  section: { color: colors.navy, fontWeight: '800', fontSize: 19, marginBottom: 10 },
  emptyCard: { backgroundColor: colors.white, borderRadius: 15, padding: 18 },
  emptyTitle: { color: colors.navy, fontWeight: '700', marginBottom: 4 },
  empty: { color: colors.muted, lineHeight: 20 },
  eventCard: {
    backgroundColor: colors.white,
    borderRadius: 15,
    padding: 16,
    marginBottom: 12,
  },
  eventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  badge: {
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: 'hidden',
  },
  badgeAuto: { backgroundColor: '#FCEBED', color: colors.red },
  badgeManual: { backgroundColor: colors.pale, color: colors.navy },
  time: { fontSize: 11, color: colors.muted },
  eventMessage: { color: colors.text, fontWeight: '700', fontSize: 15 },
  meta: { color: colors.muted, fontSize: 12, marginTop: 6 },
  mapLink: { color: colors.navy, fontSize: 12, fontWeight: '700', marginTop: 8 },
});
