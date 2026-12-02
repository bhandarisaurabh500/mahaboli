import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { colors } from '../../lib/theme';

const icon = (glyph: string) =>
  function TabIcon({ focused }: { focused: boolean }) {
    return <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.55 }}>{glyph}</Text>;
  };

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: '700' },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.white, borderTopColor: colors.border },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'महाबोली', tabBarLabel: 'मुख्यपृष्ठ', tabBarIcon: icon('🏠') }} />
      <Tabs.Screen name="contribute" options={{ title: 'योगदान द्या', tabBarLabel: 'योगदान', tabBarIcon: icon('✍️') }} />
      <Tabs.Screen name="browse" options={{ title: 'बोली शब्दकोश', tabBarLabel: 'शब्दकोश', tabBarIcon: icon('📖') }} />
      <Tabs.Screen name="about" options={{ title: 'माहिती', tabBarLabel: 'माहिती', tabBarIcon: icon('ℹ️') }} />
    </Tabs>
  );
}
