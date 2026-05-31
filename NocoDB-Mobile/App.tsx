import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { initDatabase, seedDemoData } from './src/db/schema';
import { getBases } from './src/db/queries';
import { HomeScreen } from './src/screens/HomeScreen';
import { BaseScreen } from './src/screens/BaseScreen';
import { TableScreen } from './src/screens/TableScreen';
import type { Base, Table } from './src/types';
import { colors } from './src/components/common/theme';

type Screen = 'home' | 'base' | 'table';

export default function App() {
  const [ready, setReady] = useState(false);
  const [screen, setScreen] = useState<Screen>('home');
  const [activeBase, setActiveBase] = useState<Base | null>(null);
  const [activeTable, setActiveTable] = useState<Table | null>(null);

  useEffect(() => {
    async function init() {
      await initDatabase();
      const existing = await getBases();
      if (existing.length === 0) {
        await seedDemoData();
      }
      setReady(true);
    }
    init();
  }, []);

  if (!ready) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        {screen === 'home' && (
          <HomeScreen
            onBaseSelect={(base) => {
              setActiveBase(base);
              setScreen('base');
            }}
          />
        )}
        {screen === 'base' && activeBase && (
          <BaseScreen
            base={activeBase}
            onBack={() => setScreen('home')}
            onTableSelect={(table) => {
              setActiveTable(table);
              setScreen('table');
            }}
          />
        )}
        {screen === 'table' && activeTable && activeBase && (
          <TableScreen
            table={activeTable}
            base={activeBase}
            onBack={() => setScreen('base')}
          />
        )}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
});
