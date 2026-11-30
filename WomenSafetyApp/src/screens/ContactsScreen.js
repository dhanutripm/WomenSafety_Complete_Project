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

  return <View style={styles.page}>
    <Text style={styles.heading}>Emergency contacts</Text>
    <View style={styles.card}>
      <TextInput style={styles.input} placeholder="Contact name" value={name} onChangeText={setName} />
      <TextInput style={styles.input} placeholder="Phone number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <Button title="Add contact" onPress={addContact} busy={busy} />
    </View>
    <FlatList data={contacts} keyExtractor={item => item._id || item.id}
      ListEmptyComponent={<Text style={styles.empty}>No contacts added yet.</Text>}
      renderItem={({ item }) => <View style={styles.item}>
        <View style={{ flex: 1 }}><Text style={styles.name}>{item.name}</Text><Text style={styles.phone}>{item.phone}</Text></View>
        <Text style={styles.delete} onPress={() => removeContact(item._id || item.id)}>Delete</Text>
      </View>} />
  </View>;
}
const styles = StyleSheet.create({
  page: { flex: 1, padding: 18, backgroundColor: colors.pale },
  heading: { fontSize: 24, color: colors.navy, fontWeight: '800', marginBottom: 15 },
  card: { backgroundColor: colors.white, borderRadius: 15, padding: 14, marginBottom: 16 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 12, marginBottom: 9, backgroundColor: 'white' },
  item: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.white, padding: 15, borderRadius: 12, marginBottom: 9 },
  name: { fontWeight: '700', color: colors.text }, phone: { color: colors.muted, marginTop: 3 },
  delete: { color: colors.red, fontWeight: '700', padding: 8 }, empty: { color: colors.muted, textAlign: 'center', marginTop: 30 }
});
