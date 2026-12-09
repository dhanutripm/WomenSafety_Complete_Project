import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, TextInput, FlatList, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { apiRequest } from '../services/api';
import Button from '../components/Button';
import { colors } from '../theme';

export default function ContactsScreen() {
  const [contacts, setContacts] = useState([]);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await apiRequest('/contacts');
      setContacts(Array.isArray(data) ? data : (data.contacts || []));
    } catch (e) { Alert.alert('Could not load contacts', e.message); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function addContact() {
    if (!name.trim() || !phone.trim()) return Alert.alert('Missing details', 'Enter contact name and phone number.');
    setBusy(true);
    try {
      await apiRequest('/contacts', 'POST', { name: name.trim(), phone: phone.trim() });
      setName(''); setPhone('');
      await load();
    } catch (e) { Alert.alert('Could not add contact', e.message); }
    finally { setBusy(false); }
  }

  async function removeContact(id) {
    try { await apiRequest(`/contacts/${id}`, 'DELETE'); await load(); }
    catch (e) { Alert.alert('Could not delete contact', e.message); }
  }

  return (
    <View style={styles.page}>
      <Text style={styles.eyebrow}>SAFEHER</Text>
      <Text style={styles.heading}>Emergency Contacts</Text>
      <Text style={styles.subtitle}>Keep your trusted people close when you need support.</Text>

      <View style={styles.formCard}>
        <Text style={styles.formTitle}>Add a trusted contact</Text>
        <TextInput style={styles.input} placeholder="Contact name" placeholderTextColor="#9B927F" value={name} onChangeText={setName} />
        <TextInput style={styles.input} placeholder="Phone number" placeholderTextColor="#9B927F" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
        <Button title="Add contact" onPress={addContact} busy={busy} />
      </View>

      <Text style={styles.listHeading}>Your Trusted Contacts</Text>
      <FlatList
        data={contacts}
        keyExtractor={item => item._id || item.id}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={<Text style={styles.empty}>No contacts added yet.</Text>}
        renderItem={({ item }) => (
          <View style={styles.item}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{(item.name || '?').charAt(0).toUpperCase()}</Text></View>
            <View style={styles.person}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.phone}>{item.phone}</Text>
            </View>
            <Text style={styles.delete} onPress={() => removeContact(item._id || item.id)}>Delete</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, width: '100%', paddingHorizontal: 22, paddingTop: 22, paddingBottom: 14, backgroundColor: colors.pale },
  eyebrow: { color: colors.mutedGold, fontSize: 11, fontWeight: '800', letterSpacing: 3, marginBottom: 10 },
  heading: { fontSize: 26, color: colors.navy, fontWeight: '800' },
  subtitle: { color: colors.muted, fontSize: 13, marginTop: 8, marginBottom: 24 },
  formCard: { backgroundColor: colors.white, borderRadius: 18, padding: 18, borderWidth: 1, borderColor: colors.border, marginBottom: 26 },
  formTitle: { fontSize: 15, color: colors.navy, fontWeight: '800', marginBottom: 14 },
  input: { borderWidth: 1, borderColor: colors.gold, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 14, marginBottom: 10, backgroundColor: colors.white, color: colors.text, fontSize: 14 },
  listHeading: { fontSize: 18, color: colors.navy, fontWeight: '800', marginBottom: 14 },
  listContent: { paddingBottom: 20 },
  item: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, padding: 15, borderRadius: 16, borderWidth: 1, borderColor: colors.border, marginBottom: 10 },
  avatar: { width: 46, height: 46, borderRadius: 15, backgroundColor: colors.lavender, borderWidth: 1, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center', marginRight: 13 },
  avatarText: { color: colors.navy, fontWeight: '800', fontSize: 18 },
  person: { flex: 1 },
  name: { fontWeight: '800', color: colors.text, fontSize: 14 },
  phone: { color: colors.muted, marginTop: 4, fontSize: 12 },
  delete: { color: colors.red, fontWeight: '800', padding: 8, fontSize: 12 },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 30 },
});
