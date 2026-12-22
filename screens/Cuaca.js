import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  Share,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const FAVORITES_KEY = '@cuaca/favorite-cities';
const UNIT_KEY = '@cuaca/temperature-unit';

function deskripsi(kode) {
  if (kode == null) return 'Cuaca';
  if (kode === 0) return 'Cerah';
  if (kode <= 3) return 'Berawan';
  if (kode === 45 || kode === 48) return 'Berkabut';
  if (kode >= 51 && kode <= 55) return 'Gerimis';
  if (kode >= 56 && kode <= 57) return 'Gerimis beku';
  if (kode >= 61 && kode <= 67) return 'Hujan';
  if (kode >= 71 && kode <= 77) return 'Salju';
  if (kode >= 80 && kode <= 82) return 'Hujan lokal';
  if (kode >= 85 && kode <= 86) return 'Hujan salju';
  if (kode >= 95 && kode <= 99) return 'Badai petir';
  return 'Tidak diketahui';
}

function ikonCuaca(kode) {
  if (kode === 0) return '☀';
  if (kode <= 3) return '☁';
  if (kode === 45 || kode === 48) return '≋';
  if (kode >= 71 && kode <= 77) return '❄';
  if (kode >= 85 && kode <= 86) return '❄';
  if (kode >= 95 && kode <= 99) return '⚡';
  if (kode >= 51) return '☂';
  return '☁';
}

function labelHari(tanggal, index) {
  if (index === 0) return 'Hari ini';
  if (index === 1) return 'Besok';
  return HARI[new Date(`${tanggal}T00:00:00`).getDay()];
}

function suhuTampilan(nilai, satuan) {
  if (nilai == null || Number.isNaN(Number(nilai))) return '--';
  const hasil = satuan === 'F' ? (Number(nilai) * 9) / 5 + 32 : Number(nilai);
  return `${Math.round(hasil)}°${satuan}`;
}

function labelJam(waktu) {
  return waktu?.slice(11, 16) ?? '--:--';
}

export default function Cuaca({ route }) {
  const kota = route.params?.kota;
  const [data, setData] = useState(null);
  const [memuat, setMemuat] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [satuan, setSatuan] = useState('C');
  const [isFavorit, setIsFavorit] = useState(false);
  const [favoritError, setFavoritError] = useState('');
  const [notice, setNotice] = useState('');

  const ambilCuaca = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    else setMemuat(true);
    try {
      const url =
        'https://api.open-meteo.com/v1/forecast' +
        `?latitude=${kota.latitude}&longitude=${kota.longitude}` +
        '&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m' +
        '&hourly=temperature_2m,weather_code,precipitation_probability' +
        '&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset' +
        '&temperature_unit=celsius&wind_speed_unit=kmh&timezone=auto&forecast_days=7';
      const res = await fetch(url);
      if (!res.ok) throw new Error('Server cuaca tidak merespons.');
      const hasil = await res.json();
      if (!hasil.current || !hasil.hourly || !hasil.daily) throw new Error('Data cuaca tidak lengkap.');
      setData(hasil);
      setError('');
    } catch (_e) {
      setError('Gagal mengambil data cuaca. Tarik untuk mencoba lagi.');
    } finally {
      setMemuat(false);
      setRefreshing(false);
    }
  }, [kota]);

  useEffect(() => {
    Promise.resolve().then(() => ambilCuaca());
  }, [ambilCuaca]);

  useEffect(() => {
    let aktif = true;
    AsyncStorage.getItem(UNIT_KEY)
      .then((tersimpan) => {
        if (aktif && (tersimpan === 'C' || tersimpan === 'F')) setSatuan(tersimpan);
      })
      .catch(() => {
        if (aktif) setNotice('Preferensi suhu tidak dapat dimuat; menggunakan °C.');
      });
    return () => { aktif = false; };
  }, []);

  const muatStatusFavorit = useCallback(async () => {
    if (!kota) return;
    try {
      const tersimpan = await AsyncStorage.getItem(FAVORITES_KEY);
      const daftar = tersimpan ? JSON.parse(tersimpan) : [];
      setIsFavorit(daftar.some((item) => String(item.id) === String(kota.id)
        || (item.latitude === kota.latitude && item.longitude === kota.longitude)));
    } catch (_e) {
      setFavoritError('Status favorit tidak dapat dibaca.');
    }
  }, [kota]);

  useFocusEffect(
    useCallback(() => {
      muatStatusFavorit();
    }, [muatStatusFavorit]),
  );

  async function toggleFavorit() {
    setFavoritError('');
    try {
      const tersimpan = await AsyncStorage.getItem(FAVORITES_KEY);
      const daftar = tersimpan ? JSON.parse(tersimpan) : [];
      const ada = daftar.some((item) => String(item.id) === String(kota.id)
        || (item.latitude === kota.latitude && item.longitude === kota.longitude));
      const terbaru = ada
        ? daftar.filter((item) => !(String(item.id) === String(kota.id)
          || (item.latitude === kota.latitude && item.longitude === kota.longitude)))
        : [...daftar, kota];
      await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(terbaru));
      setIsFavorit(!ada);
    } catch (_e) {
      setFavoritError('Perubahan favorit gagal disimpan. Coba lagi.');
    }
  }

  async function ubahSatuan(unit) {
    setSatuan(unit);
    setNotice('');
    try {
      await AsyncStorage.setItem(UNIT_KEY, unit);
    } catch (_e) {
      setNotice('Preferensi suhu tidak dapat disimpan.');
    }
  }

  if (memuat) {
    return (
      <View style={styles.tengah}>
        <ActivityIndicator size="large" color="#4169E1" />
        <Text style={styles.loadingText}>Memuat prakiraan cuaca…</Text>
      </View>
    );
  }
  if (error !== '' && !data) {
    return (
      <ScrollView
        contentContainerStyle={styles.tengah}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => ambilCuaca(true)} tintColor="#4169E1" />}
      >
        <Text style={styles.error}>{error}</Text>
        <Pressable style={styles.retryButton} onPress={() => ambilCuaca(true)}>
          <Text style={styles.retryText}>Coba lagi</Text>
        </Pressable>
      </ScrollView>
    );
  }

  const { current, daily, hourly } = data;
  const indeksSaatIni = hourly.time.findIndex((waktu) => waktu >= current.time);
  const mulaiJam = indeksSaatIni < 0 ? 0 : indeksSaatIni;
  const prakiraanJam = hourly.time.slice(mulaiJam, mulaiJam + 24);
  const peluangHujan = hourly.precipitation_probability?.[mulaiJam] ?? 0;

  async function bagikanCuaca() {
    try {
      await Share.share({
        message: `Cuaca di ${kota.name}: ${suhuTampilan(current.temperature_2m, satuan)}, ${deskripsi(current.weather_code)}. Data dari Open-Meteo.`,
      });
    } catch (_e) {
      setError('Cuaca berhasil dimuat, tetapi tidak dapat dibagikan.');
    }
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => ambilCuaca(true)} tintColor="#4169E1" colors={['#4169E1']} />}
    >
      {error !== '' && <Text style={styles.inlineError}>{error}</Text>}
      {notice !== '' && <Text style={styles.notice}>{notice}</Text>}
      <View style={styles.kartu}>
        <View style={styles.cardTop}>
          <View style={styles.cityHeading}>
            <Text style={styles.kota}>{[kota.name, kota.admin1].filter(Boolean).join(', ')}</Text>
            <Text style={styles.country}>{kota.country ?? 'Prakiraan lokal'}</Text>
          </View>
          <Text style={styles.weatherGlyph}>{ikonCuaca(current.weather_code)}</Text>
        </View>
        <Text style={styles.kondisi}>{deskripsi(current.weather_code)}</Text>
        <View style={styles.temperatureRow}>
          <Text style={styles.suhu}>{suhuTampilan(current.temperature_2m, satuan)}</Text>
          <View style={styles.unitToggle}>
            {['C', 'F'].map((unit) => (
              <Pressable
                key={unit}
                onPress={() => ubahSatuan(unit)}
                style={[styles.unitOption, satuan === unit && styles.unitSelected]}
                accessibilityRole="button"
                accessibilityLabel={`Gunakan derajat ${unit === 'C' ? 'Celcius' : 'Fahrenheit'}`}
              >
                <Text style={[styles.unitText, satuan === unit && styles.unitTextSelected]}>{unit === 'C' ? '°C' : '°F'}</Text>
              </Pressable>
            ))}
          </View>
        </View>
        <Text style={styles.detail}>
          Terasa seperti {suhuTampilan(current.apparent_temperature, satuan)}
        </Text>
        <View style={styles.heroActions}>
          <Pressable style={[styles.favoriteButton, isFavorit && styles.favoriteActive]} onPress={toggleFavorit} accessibilityRole="button">
            <Text style={[styles.favoriteButtonText, isFavorit && styles.favoriteActiveText]}>
              {isFavorit ? '♥  Favorit' : '♡  Simpan'}
            </Text>
          </Pressable>
          <Pressable style={styles.shareButton} onPress={bagikanCuaca} accessibilityRole="button">
            <Text style={styles.shareButtonText}>↗  Bagikan</Text>
          </Pressable>
        </View>
      </View>

      {favoritError !== '' && <Text style={styles.inlineError}>{favoritError}</Text>}

      <View style={styles.metricGrid}>
        <View style={styles.metricCard}>
          <Text style={styles.metricIcon}>💧</Text>
          <View><Text style={styles.metricLabel}>Kelembapan</Text><Text style={styles.metricValue}>{current.relative_humidity_2m}%</Text></View>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricIcon}>〰</Text>
          <View><Text style={styles.metricLabel}>Kecepatan angin</Text><Text style={styles.metricValue}>{Math.round(current.wind_speed_10m)} km/j</Text></View>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricIcon}>🌡</Text>
          <View><Text style={styles.metricLabel}>Terasa seperti</Text><Text style={styles.metricValue}>{suhuTampilan(current.apparent_temperature, satuan)}</Text></View>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricIcon}>☂</Text>
          <View><Text style={styles.metricLabel}>Peluang hujan</Text><Text style={styles.metricValue}>{peluangHujan}%</Text></View>
        </View>
      </View>

      <View style={styles.sunCard}>
        <View style={styles.sunItem}>
          <Text style={styles.sunGlyph}>☀</Text>
          <View><Text style={styles.sunLabel}>Matahari terbit</Text><Text style={styles.sunTime}>{labelJam(daily.sunrise?.[0])}</Text></View>
        </View>
        <View style={styles.sunDivider} />
        <View style={styles.sunItem}>
          <Text style={[styles.sunGlyph, styles.sunsetGlyph]}>◒</Text>
          <View><Text style={styles.sunLabel}>Matahari terbenam</Text><Text style={styles.sunTime}>{labelJam(daily.sunset?.[0])}</Text></View>
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.judulBagian}>Per jam</Text>
        <Text style={styles.sectionHint}>24 jam ke depan</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hourlyList}>
        {prakiraanJam.map((waktu, offset) => {
          const index = mulaiJam + offset;
          return (
            <View key={waktu} style={styles.hourCard}>
              <Text style={styles.hourTime}>{labelJam(waktu)}</Text>
              <Text style={styles.hourGlyph}>{ikonCuaca(hourly.weather_code[index])}</Text>
              <Text style={styles.hourTemp}>{suhuTampilan(hourly.temperature_2m[index], satuan)}</Text>
              <Text style={styles.rainChance}>☂ {hourly.precipitation_probability?.[index] ?? 0}%</Text>
            </View>
          );
        })}
      </ScrollView>

      <View style={styles.sectionHeader}>
        <Text style={styles.judulBagian}>Prakiraan 7 hari</Text>
        <Text style={styles.sectionHint}>Min · Maks</Text>
      </View>
      {daily.time.map((tgl, i) => (
        <View key={tgl} style={styles.baris}>
          <Text style={styles.hari}>{labelHari(tgl, i)}</Text>
          <Text style={styles.kondisiHari}>{deskripsi(daily.weather_code[i])}</Text>
          <Text style={styles.rentang}>
            <Text style={styles.minTemp}>{suhuTampilan(daily.temperature_2m_min[i], satuan)}</Text>
            {'  '}{suhuTampilan(daily.temperature_2m_max[i], satuan)}
          </Text>
        </View>
      ))}
      <Text style={styles.attribution}>Prakiraan diperbarui saat ditarik ke bawah · Open-Meteo</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F6F8FC' },
  content: { padding: 20, paddingBottom: 36 },
  tengah: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F6F8FC', padding: 24 },
  loadingText: { color: '#778398', marginTop: 14, fontSize: 14 },
  error: { color: '#B42318', textAlign: 'center', lineHeight: 22 },
  inlineError: { color: '#B42318', backgroundColor: '#FFF0EF', padding: 12, borderRadius: 12, marginBottom: 12 },
  retryButton: { backgroundColor: '#4169E1', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 14, marginTop: 16 },
  retryText: { color: '#FFFFFF', fontWeight: '700' },
  kartu: { backgroundColor: '#243B75', borderRadius: 28, padding: 22, marginBottom: 26, shadowColor: '#14213D', shadowOpacity: 0.12, shadowRadius: 18, shadowOffset: { width: 0, height: 9 }, elevation: 5 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cityHeading: { flex: 1, paddingRight: 12 },
  kota: { color: '#FFFFFF', fontSize: 19, fontWeight: '700' },
  country: { color: '#C4D0F4', fontSize: 13, marginTop: 4 },
  weatherGlyph: { color: '#FFD36A', fontSize: 34 },
  suhu: { color: '#FFFFFF', fontSize: 64, fontWeight: '800', letterSpacing: -2 },
  temperatureRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 3 },
  unitToggle: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 13, padding: 4 },
  unitOption: { minWidth: 42, paddingVertical: 7, alignItems: 'center', borderRadius: 10 },
  unitSelected: { backgroundColor: '#FFFFFF' },
  unitText: { color: '#D8E0FA', fontSize: 13, fontWeight: '700' },
  unitTextSelected: { color: '#243B75' },
  kondisi: { color: '#E2E9FF', fontSize: 16, marginTop: 18 },
  detail: { color: '#C4D0F4', fontSize: 13, marginTop: 13 },
  heroActions: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 18 },
  favoriteButton: { borderColor: 'rgba(255,255,255,0.42)', borderWidth: 1, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10 },
  favoriteActive: { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' },
  favoriteButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  favoriteActiveText: { color: '#243B75' },
  shareButton: { backgroundColor: 'rgba(255,255,255,0.13)', borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10 },
  shareButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  metricGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginTop: -10, marginBottom: 22 },
  metricCard: { width: '48.3%', minHeight: 82, flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 17, padding: 12, marginBottom: 10, borderWidth: 1, borderColor: '#E9EDF4' },
  metricIcon: { color: '#4169E1', fontSize: 19, marginRight: 9, width: 24, textAlign: 'center' },
  metricLabel: { color: '#8A96A8', fontSize: 10, fontWeight: '600' },
  metricValue: { color: '#14213D', fontSize: 13, fontWeight: '800', marginTop: 4 },
  sunCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E9EDF4', borderRadius: 18, padding: 16, marginBottom: 26 },
  sunItem: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  sunGlyph: { color: '#E6A82E', fontSize: 23, marginRight: 10 },
  sunsetGlyph: { color: '#6A7EBB' },
  sunLabel: { color: '#8A96A8', fontSize: 10 },
  sunTime: { color: '#14213D', fontWeight: '800', fontSize: 15, marginTop: 3 },
  sunDivider: { width: 1, height: 36, backgroundColor: '#E9EDF4', marginHorizontal: 12 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  judulBagian: { fontSize: 18, fontWeight: '800', color: '#14213D' },
  sectionHint: { fontSize: 12, color: '#8A96A8' },
  hourlyList: { paddingBottom: 28, paddingRight: 4 },
  hourCard: { width: 82, alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 18, paddingVertical: 13, marginRight: 9, borderWidth: 1, borderColor: '#E9EDF4' },
  hourTime: { color: '#778398', fontSize: 12, fontWeight: '600' },
  hourGlyph: { color: '#E6A82E', fontSize: 21, marginVertical: 9 },
  hourTemp: { color: '#14213D', fontSize: 14, fontWeight: '800' },
  rainChance: { color: '#6F88D7', fontSize: 10, fontWeight: '600', marginTop: 7 },
  baris: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 15,
    paddingHorizontal: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E9EDF4',
  },
  hari: { width: 70, fontWeight: '700', color: '#14213D' },
  kondisiHari: { flex: 1, color: '#778398', fontSize: 13 },
  rentang: { color: '#14213D', fontWeight: '700', fontSize: 13 },
  minTemp: { color: '#9AA5B5', fontWeight: '500' },
  attribution: { textAlign: 'center', color: '#9AA5B5', fontSize: 12, marginTop: 18 },
});
