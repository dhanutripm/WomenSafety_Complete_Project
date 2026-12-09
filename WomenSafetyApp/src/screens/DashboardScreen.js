import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity, Linking, Alert } from 'react-native';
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
    if (isRefresh) setRefreshing(true); else setLoading(true);
    try {
      const [eventsRes, contactsRes] = await Promise.all([apiRequest('/events'), apiRequest('/contacts')]);
      const eventList = Array.isArray(eventsRes) ? eventsRes : (eventsRes.events || []);
      const contactList = Array.isArray(contactsRes) ? contactsRes : (contactsRes.contacts || []);
      setEvents(eventList);
      setContactCount(contactList.length);
    } catch (e) { Alert.alert('Could not load dashboard', e.message); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useFocusEffect(useCallback(() => { loadDashboard(false); }, [loadDashboard]));

  const totalAlerts = events.length;
  const autoCount = events.filter(ev => ev.type === 'MCED' || ev.details?.triggerType === 'AUTO_DETECTION').length;
  const manualCount = totalAlerts - autoCount;

  function openMap(location) {
    if (!location || typeof location.latitude !== 'number' || typeof location.longitude !== 'number') return;
    const url = `https://maps.google.com/?q=${location.latitude},${location.longitude}`;
    Linking.openURL(url).catch(() => Alert.alert('Unable to open maps', 'Could not launch the map application.'));
  }

  return (
    <ScrollView contentContainerStyle={styles.page} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => loadDashboard(true)} />}>
      <View style={styles.headingRow}>
        <View>
          <Text style={styles.eyebrow}>SAFEHER</Text>
          <Text style={styles.heading}>Your Safety</Text>
          <Text style={styles.subtitle}>Your personal safety overview</Text>
        </View>
        <View style={styles.avatar}><Text style={styles.avatarText}>S</Text></View>
      </View>

      <View style={styles.heroCard}>
        <Text style={styles.heroEyebrow}>YOUR SAFETY STATUS</Text>
        <View style={styles.heroContent}>
          <Text style={styles.heroTitle}>Stay safe.{"\n"}Stay confident.</Text>
          <View style={styles.heroSparkle}><Text style={styles.sparkleText}>✦</Text></View>
        </View>
        <View style={styles.heroDivider} />
        <View style={styles.readyRow}><View style={styles.readyDot} /><Text style={styles.readyText}>{contactCount > 0 ? 'Your trusted contacts are ready' : 'Add emergency contacts to get started'}</Text></View>
      </View>

      <View style={styles.sectionRow}><Text style={styles.section}>Your Activity</Text><Text style={styles.overview}>OVERVIEW</Text></View>
      <View style={styles.statsRow}>
        <View style={styles.statCard}><Text style={styles.statIcon}>!</Text><Text style={styles.statValue}>{totalAlerts}</Text><Text style={styles.statLabel}>Total Alerts</Text></View>
        <View style={styles.statCard}><Text style={styles.statIcon}>⌁</Text><Text style={styles.statValue}>{autoCount}</Text><Text style={styles.statLabel}>Auto Alerts</Text></View>
        <View style={styles.statCard}><Text style={styles.statIcon}>♡</Text><Text style={styles.statValue}>{contactCount}</Text><Text style={styles.statLabel}>Contacts</Text></View>
      </View>

      <Text style={styles.section}>Safety Overview</Text>
      <View style={styles.summaryCard}>
        <View style={styles.summaryHead}><View style={styles.summaryIcon}><Text style={styles.summarySparkle}>✦</Text></View><View style={{flex:1}}><Text style={styles.summaryTitle}>Emergency Readiness</Text><Text style={styles.summarySub}>Your safety setup at a glance</Text></View></View>
        <Text style={styles.summaryLine}>Emergency Contacts: {contactCount > 0 ? `${contactCount} configured` : 'None added yet'}</Text>
        <Text style={styles.summaryLine}>Manual SOS Alerts: {manualCount}  •  Auto-Detection Alerts: {autoCount}</Text>
        <View style={styles.quickRow}>
          <View style={{flex:1}}><Button title="Open MCED" outline onPress={() => navigation.navigate('MCED')} /></View>
          <View style={{width:10}} />
          <View style={{flex:1}}><Button title="Contacts" outline onPress={() => navigation.navigate('Contacts')} /></View>
        </View>
      </View>

      <Text style={styles.section}>Alert History</Text>
      {loading ? <Text style={styles.empty}>Loading event history...</Text> : events.length === 0 ? (
        <View style={styles.emptyCard}><Text style={styles.emptyTitle}>No alerts recorded yet</Text><Text style={styles.empty}>Manual SOS alerts and MCED auto-detections will appear here with timestamps and locations.</Text></View>
      ) : events.map((item, idx) => {
        const isAuto = item.type === 'MCED' || item.details?.triggerType === 'AUTO_DETECTION';
        const hasLocation = item.location && typeof item.location.latitude === 'number' && typeof item.location.longitude === 'number';
        return (
          <View key={item._id || item.id || String(idx)} style={styles.eventCard}>
            <View style={styles.eventHeader}><Text style={[styles.badge, isAuto ? styles.badgeAuto : styles.badgeManual]}>{isAuto ? 'AUTO-DETECTION' : 'MANUAL SOS'}</Text><Text style={styles.time}>{formatTimestamp(item.createdAt)}</Text></View>
            <Text style={styles.eventMessage}>{item.message || 'Emergency SOS alert'}</Text>
            {typeof item.details?.riskScore === 'number' && <Text style={styles.meta}>Risk Score: {item.details.riskScore}/100{item.details.activity ? `  •  Activity: ${item.details.activity}` : ''}</Text>}
            {hasLocation ? <TouchableOpacity onPress={() => openMap(item.location)}><Text style={styles.mapLink}>Location: {item.location.latitude.toFixed(5)}, {item.location.longitude.toFixed(5)} (Open in Maps)</Text></TouchableOpacity> : <Text style={styles.meta}>Location: Not captured</Text>}
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, width: '100%', maxWidth: 960, alignSelf: 'center', padding: 22, backgroundColor: colors.pale },
  headingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 },
  eyebrow: { color: colors.mutedGold, fontSize: 11, fontWeight: '800', letterSpacing: 3, marginBottom: 10 },
  heading: { fontSize: 32, color: colors.navy, fontWeight: '800' },
  subtitle: { color: colors.muted, marginTop: 6, fontSize: 13 },
  avatar: { width: 52, height: 52, borderRadius: 28, borderWidth: 2, borderColor: colors.gold, backgroundColor: colors.lavender, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: colors.navy, fontWeight: '800', fontSize: 18 },
  heroCard: { backgroundColor: colors.navy, borderRadius: 24, borderWidth: 1, borderColor: colors.gold, padding: 26, marginBottom: 30, elevation: 5 },
  heroEyebrow: { color: colors.gold, fontSize: 10, fontWeight: '800', letterSpacing: 2, marginBottom: 18 },
  heroContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroTitle: { color: colors.white, fontSize: 28, lineHeight: 40, fontWeight: '800' },
  heroSparkle: { width: 64, height: 64, borderRadius: 18, borderWidth: 1, borderColor: colors.gold, backgroundColor: colors.charcoal, alignItems: 'center', justifyContent: 'center' },
  sparkleText: { color: '#E7C45C', fontSize: 34 },
  heroDivider: { height: 1, backgroundColor: '#51452B', marginVertical: 22 },
  readyRow: { flexDirection: 'row', alignItems: 'center' },
  readyDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#77A889', marginRight: 10 },
  readyText: { color: colors.pale, fontSize: 12, fontWeight: '600' },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  section: { color: colors.navy, fontWeight: '800', fontSize: 19, marginBottom: 14, marginTop: 4 },
  overview: { color: colors.mutedGold, fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  statsRow: { flexDirection: 'row', marginHorizontal: -4, marginBottom: 28 },
  statCard: { flex: 1, backgroundColor: colors.white, borderRadius: 18, padding: 16, alignItems: 'center', marginHorizontal: 4, borderWidth: 1, borderColor: colors.border, elevation: 2 },
  statIcon: { color: colors.mutedGold, backgroundColor: '#F3EEDC', borderWidth: 1, borderColor: '#E7D6A7', borderRadius: 12, overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 4, fontSize: 18, marginBottom: 12 },
  statValue: { fontSize: 25, fontWeight: '800', color: colors.navy },
  statLabel: { fontSize: 11, color: colors.muted, marginTop: 6, fontWeight: '700' },
  summaryCard: { backgroundColor: colors.white, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: colors.border, marginBottom: 24 },
  summaryHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  summaryIcon: { width: 48, height: 48, borderRadius: 15, backgroundColor: '#F3EEDC', borderWidth: 1, borderColor: '#E7D6A7', alignItems: 'center', justifyContent: 'center', marginRight: 13 },
  summarySparkle: { color: colors.mutedGold, fontSize: 24 },
  summaryTitle: { color: colors.navy, fontSize: 16, fontWeight: '800' },
  summarySub: { color: colors.muted, fontSize: 11, marginTop: 4 },
  summaryLine: { color: colors.muted, fontSize: 12, marginBottom: 7 },
  quickRow: { flexDirection: 'row', marginTop: 8 },
  emptyCard: { backgroundColor: colors.white, borderRadius: 16, padding: 18, borderWidth: 1, borderColor: colors.border },
  emptyTitle: { color: colors.navy, fontWeight: '800', marginBottom: 6 },
  empty: { color: colors.muted, lineHeight: 20 },
  eventCard: { backgroundColor: colors.white, borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  eventHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  badge: { fontSize: 10, fontWeight: '800', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8, overflow: 'hidden' },
  badgeAuto: { backgroundColor: '#FCEBED', color: colors.red },
  badgeManual: { backgroundColor: colors.lavender, color: colors.navy },
  time: { fontSize: 10, color: colors.muted },
  eventMessage: { color: colors.text, fontWeight: '700', fontSize: 14 },
  meta: { color: colors.muted, fontSize: 11, marginTop: 6 },
  mapLink: { color: colors.mutedGold, fontSize: 11, fontWeight: '700', marginTop: 8 },
});
