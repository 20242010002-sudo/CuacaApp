import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import CariKota from './screens/CariKota';
import Cuaca from './screens/Cuaca';

// Stack = tumpukan layar. Layar baru muncul di atas, tombol back membuangnya.
const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <NavigationContainer>
      <StatusBar style="dark" />
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: '#F6F8FC' },
          headerTintColor: '#14213D',
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: '#F6F8FC' },
        }}
      >
        <Stack.Screen
          name="CariKota"
          component={CariKota}
          options={{ title: 'Cuaca', headerLargeTitle: true }}
        />
        <Stack.Screen
          name="Cuaca"
          component={Cuaca}
          options={({ route }) => ({ title: route.params?.kota?.name ?? 'Detail Cuaca' })}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
