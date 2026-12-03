import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';
import { colors } from '../../lib/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

const icon = (on: IconName, off: IconName) =>
  function TabIcon({ focused, color, size }: { focused: boolean; color: ColorValue; size: number }) {
    return <Ionicons name={focused ? on : off} size={size} color={(color ?? undefined) as string | undefined} />;
  };

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: '700', fontSize: 19 },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.white, borderTopColor: colors.border, minHeight: 60 },
        tabBarLabelStyle: { fontSize: 13, fontWeight: '600' },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'महाबोली', tabBarLabel: 'मुख्यपृष्ठ', tabBarIcon: icon('home', 'home-outline') }}
      />
      <Tabs.Screen
        name="contribute"
        options={{ title: 'योगदान द्या', tabBarLabel: 'योगदान', tabBarIcon: icon('create', 'create-outline') }}
      />
      <Tabs.Screen
        name="browse"
        options={{ title: 'बोली शब्दकोश', tabBarLabel: 'शब्दकोश', tabBarIcon: icon('book', 'book-outline') }}
      />
      <Tabs.Screen
        name="about"
        options={{
          title: 'माहिती',
          tabBarLabel: 'माहिती',
          tabBarIcon: icon('information-circle', 'information-circle-outline'),
        }}
      />
    </Tabs>
  );
}
