import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

const FAVORITES_KEY = '@cuaca/favorite-cities';
const RECENTS_KEY = '@cuaca/recent-cities';

export default function CariKota({ navigation }) {
  const [kata, setKata] = useState('');
  const [hasil, setHasil] = useState([]);
  const [favorit, setFavorit] = useState([]);
  const [terakhirDibuka, setTerakhirDibuka] = useState([]);
  const [memuat, setMemuat] = useState(false);
  const [memuatFavorit, setMemuatFavorit] = useState(false);
  const [error, setError] = useState('');
  const [sudahMencari, setSudahMencari] = useState(false);

  const muatFavorit = useCallback(async () => {
    setMemuatFavorit(true);
    try {
      const tersimpan = await AsyncStorage.getItem(FAVORITES_KEY);
      const recentTersimpan = await AsyncStorage.getItem(RECENTS_KEY);
      setFavorit(tersimpan ? JSON.parse(tersimpan) : []);
      setTerakhirDibuka(recentTersimpan ? JSON.parse(recentTersimpan) : []);
    } catch (_e) {
      setError('Daftar kota favorit tidak dapat dimuat.');
    } finally {
      setMemuatFavorit(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      muatFavorit();
    }, [muatFavorit]),
  );

  async function cari() {
    const q = kata.trim();
    if (q === '') {
      setError('Masukkan nama kota untuk memulai pencarian.');
      setHasil([]);
      return;
    }

    Keyboard.dismiss();
    setMemuat(true);
    setError('');
    setSudahMencari(true);
    try {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=10&language=id&format=json`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('Server bermasalah');
      const data = await res.json();
      const daftar = data.results ?? [];
      setHasil(daftar);
    } catch (_e) {
      setHasil([]);
      setError('Gagal mengambil data. Periksa koneksi internet.');
    } finally {
      setMemuat(false); // selalu dijalankan, berhasil maupun gagal
    }
  }

  async function bukaCuaca(kota) {
    setError('');
    const terbaru = [kota, ...terakhirDibuka.filter((item) => item.latitude !== kota.latitude
      || item.longitude !== kota.longitude)].slice(0, 6);
    setTerakhirDibuka(terbaru);
    try {
      await AsyncStorage.setItem(RECENTS_KEY, JSON.stringify(terbaru));
    } catch (_e) {
      // Tetap navigasi meskipun riwayat tidak dapat disimpan.
    }
    navigation.navigate('Cuaca', { kota });
  }

  async function hapusRiwayat() {
    setTerakhirDibuka([]);
    try {
      await AsyncStorage.removeItem(RECENTS_KEY);
    } catch (_e) {
      setError('Riwayat tidak dapat dihapus. Coba lagi.');
    }
  }

  async function hapusFavorit(kota) {
    const terbaru = favorit.filter((item) => !(String(item.id) === String(kota.id)
      || (item.latitude === kota.latitude && item.longitude === kota.longitude)));
    try {
      await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(terbaru));
      setFavorit(terbaru);
    } catch (_e) {
      setError('Kota favorit tidak dapat dihapus. Coba lagi.');
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.eyebrow}>OPEN-METEO • CUACA LOKAL</Text>
      <Text style={styles.heading}>Bagaimana cuaca{ '\n' }di kotamu?</Text>
      <View style={styles.baris}>
        <TextInput
          style={styles.input}
          value={kata}
          onChangeText={setKata}
          placeholder="Cari nama kota…"
          placeholderTextColor="#8A96A8"
          onSubmitEditing={cari}
          returnKeyType="search"
          accessibilityLabel="Nama kota yang dicari"
        />
        <TouchableOpacity style={styles.tombol} onPress={cari} accessibilityRole="button">
          <Text style={styles.teksTombol}>Cari</Text>
        </TouchableOpacity>
      </View>

      {memuat && <ActivityIndicator size="small" color="#4169E1" style={styles.loader} />}
      {error !== '' && <Text style={styles.error}>{error}</Text>}

      <FlatList
        data={hasil}
        keyExtractor={(item, index) => String(item.id ?? `${item.latitude}-${item.longitude}-${index}`)}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={memuatFavorit} onRefresh={muatFavorit} tintColor="#4169E1" />}
        ListHeaderComponent={(
          <View style={styles.favoritesHeader}>
            <View style={styles.headingRow}>
              <Text style={styles.sectionTitle}>Kota favorit</Text>
              <Text style={styles.count}>{favorit.length}</Text>
            </View>
            {memuatFavorit && favorit.length === 0 ? (
              <ActivityIndicator color="#4169E1" style={styles.favoriteLoader} />
            ) : favorit.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyIcon}>☆</Text>
                <Text style={styles.emptyText}>Kota yang Anda simpan akan muncul di sini.</Text>
              </View>
            ) : (
              favorit.map((kota) => (
                <View
                  key={String(kota.id ?? `${kota.latitude}-${kota.longitude}`)}
                  style={styles.favoriteItem}
                >
                  <TouchableOpacity
                    style={styles.favoriteCityButton}
                    onPress={() => bukaCuaca(kota)}
                    accessibilityRole="button"
                    accessibilityLabel={`Lihat cuaca ${kota.name}`}
                  >
                    <View style={styles.cityIcon}><Text style={styles.cityIconText}>⌖</Text></View>
                    <View style={styles.cityCopy}>
                      <Text style={styles.nama}>{kota.name}</Text>
                      <Text style={styles.detail}>{[kota.admin1, kota.country].filter(Boolean).join(', ')}</Text>
                    </View>
                    <Text style={styles.chevron}>›</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => hapusFavorit(kota)}
                    accessibilityRole="button"
                    accessibilityLabel={`Hapus ${kota.name} dari favorit`}
                  >
                    <Text style={styles.removeButtonText}>×</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
            {terakhirDibuka.length > 0 && (
              <View style={styles.recentSection}>
                <View style={styles.recentHeading}>
                  <Text style={styles.recentTitle}>Terakhir dilihat</Text>
                  <TouchableOpacity onPress={hapusRiwayat} accessibilityRole="button">
                    <Text style={styles.clearText}>Hapus</Text>
                  </TouchableOpacity>
                </View>
                <FlatList
                  horizontal
                  data={terakhirDibuka}
                  keyExtractor={(item) => `${item.latitude}-${item.longitude}`}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.recentList}
                  renderItem={({ item }) => (
                    <TouchableOpacity style={styles.recentChip} onPress={() => bukaCuaca(item)}>
                      <Text style={styles.recentChipIcon}>◷</Text>
                      <Text style={styles.recentChipText}>{item.name}</Text>
                    </TouchableOpacity>
                  )}
                />
              </View>
            )}
            <Text style={[styles.sectionTitle, styles.searchHeading]}>
              {sudahMencari ? 'Hasil pencarian' : 'Temukan kota'}
            </Text>
          </View>
        )}
        ListEmptyComponent={memuat ? null : (
          <View style={styles.emptyResults}>
            <Text style={styles.emptyResultsIcon}>{sudahMencari ? '⌕' : '☀'}</Text>
            <Text style={styles.emptyResultsTitle}>
              {error !== '' ? 'Pencarian belum berhasil' : sudahMencari ? 'Kota tidak ditemukan' : 'Cari cuaca di mana?'}
            </Text>
            <Text style={styles.emptyResultsText}>
              {error !== '' ? 'Periksa koneksi internet, lalu coba lagi.' : sudahMencari ? 'Coba ejaan atau nama kota yang berbeda.' : 'Masukkan nama kota untuk melihat prakiraan cuacanya.'}
            </Text>
          </View>
        )}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.resultItem}
            onPress={() => bukaCuaca(item)}
            accessibilityRole="button"
          >
            <View style={styles.cityIcon}><Text style={styles.cityIconText}>⌖</Text></View>
            <View style={styles.cityCopy}>
              <Text style={styles.nama}>{item.name}</Text>
              <Text style={styles.detail}>{[item.admin1, item.country].filter(Boolean).join(', ')}</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </TouchableOpacity>
        )}
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F6F8FC', paddingHorizontal: 20, paddingTop: 20 },
  eyebrow: { color: '#4169E1', fontSize: 11, fontWeight: '800', letterSpacing: 1.4, marginBottom: 8 },
  heading: { color: '#14213D', fontSize: 30, lineHeight: 36, fontWeight: '800', marginBottom: 20 },
  baris: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  input: {
    flex: 1,
    minWidth: 0,
    borderWidth: 1,
    borderColor: '#E1E7F0',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#14213D',
  },
  tombol: { backgroundColor: '#4169E1', borderRadius: 16, paddingHorizontal: 20, justifyContent: 'center' },
  teksTombol: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  loader: { marginVertical: 8 },
  error: { color: '#B42318', marginBottom: 8, fontSize: 13 },
  listContent: { paddingBottom: 28 },
  favoritesHeader: { paddingTop: 8 },
  headingRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 8 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: '#14213D' },
  count: { overflow: 'hidden', backgroundColor: '#E8EEFF', color: '#4169E1', fontWeight: '700', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  emptyCard: { minHeight: 76, flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 18, padding: 16, marginBottom: 24, borderWidth: 1, borderColor: '#E9EDF4' },
  emptyIcon: { fontSize: 27, color: '#4169E1', marginRight: 12 },
  emptyText: { flex: 1, color: '#778398', lineHeight: 20 },
  favoriteLoader: { marginVertical: 18 },
  recentSection: { marginTop: 16 },
  recentHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  recentTitle: { color: '#778398', fontSize: 13, fontWeight: '700' },
  clearText: { color: '#4169E1', fontSize: 12, fontWeight: '700' },
  recentList: { paddingBottom: 4 },
  recentChip: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E9EDF4', borderRadius: 14, paddingHorizontal: 12, paddingVertical: 9, marginRight: 8 },
  recentChipIcon: { color: '#4169E1', marginRight: 6, fontSize: 14 },
  recentChipText: { color: '#44516A', fontSize: 12, fontWeight: '600' },
  favoriteItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 18, padding: 6, marginBottom: 9, borderWidth: 1, borderColor: '#E9EDF4' },
  favoriteCityButton: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', padding: 8 },
  removeButton: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: '#FFF1F0', marginRight: 6 },
  removeButtonText: { color: '#C44747', fontSize: 23, lineHeight: 25, fontWeight: '500' },
  emptyResults: { alignItems: 'center', paddingHorizontal: 24, paddingVertical: 28 },
  emptyResultsIcon: { color: '#4169E1', fontSize: 32, marginBottom: 8 },
  emptyResultsTitle: { color: '#14213D', fontSize: 15, fontWeight: '700' },
  emptyResultsText: { color: '#8A96A8', textAlign: 'center', fontSize: 13, lineHeight: 19, marginTop: 5 },
  resultItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 18, padding: 14, marginBottom: 9, borderWidth: 1, borderColor: '#E9EDF4' },
  cityIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#EEF2FF', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  cityIconText: { color: '#4169E1', fontSize: 24, fontWeight: '600' },
  cityCopy: { flex: 1, minWidth: 0 },
  nama: { fontSize: 16, fontWeight: '700', color: '#14213D' },
  detail: { fontSize: 13, color: '#778398', marginTop: 3 },
  chevron: { color: '#A5AFBF', fontSize: 26, marginLeft: 8 },
  searchHeading: { marginTop: 18, marginBottom: 12 },
});
