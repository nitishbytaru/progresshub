import React from 'react';
import { ActivityIndicator, StatusBar, View } from 'react-native';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AuthProvider, useSession } from './src/auth';
import { OFFLINE, must, useLoad } from './src/data';
import { Apple, ArrowLeftRight, ChartNoAxesColumn, ChartSpline, CirclePlus, Dumbbell, Share2, SquarePen, Trophy, UserRound } from './src/icons';
import { ChooserScreen } from './src/screens/Chooser';
import { SignInScreen } from './src/screens/SignIn';
import { AnalyticsScreen, LeaderboardScreen, OnboardingScreen, ProfileScreen, ProgressScreen, ShareScreen } from './src/screens/x';
import { CoachScreen, FitHomeScreen, FitLogScreen, FoodScreen, MeScreen } from './src/screens/fit';
import { supabase } from './src/supabase';
import { ThemeProvider, lime, plates, type Theme } from './src/theme';
import { Btn, IconBtn, Muted, Screen } from './src/ui';

const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();

const header = (t: Theme) => ({
  headerStyle: { backgroundColor: t.bg },
  headerTintColor: t.text,
  headerTitleStyle: { fontFamily: t.bold, fontSize: 18 },
  headerShadowVisible: false,
});

/** Tabs for one product. The header switches product on the left and opens the account on the right. */
const tabOptions = (t: Theme, account: string) => ({ navigation }: { navigation: any }) => ({
  ...header(t),
  headerTitleAlign: 'center' as const,
  headerLeft: () => (
    <IconBtn label="Switch between X and fit" onPress={() => navigation.navigate('Chooser')}>
      <ArrowLeftRight size={20} color={t.text} />
    </IconBtn>
  ),
  headerRight: () => (
    <IconBtn label="Profile" onPress={() => navigation.navigate(account)}>
      <UserRound size={22} color={t.text} />
    </IconBtn>
  ),
  tabBarHideOnKeyboard: true,
  tabBarStyle: { backgroundColor: t.bg, borderTopColor: t.line },
  tabBarLabelStyle: { fontFamily: t.bold, fontSize: 11 },
  tabBarActiveTintColor: t.accent,
  tabBarInactiveTintColor: t.muted,
});

type IconType = typeof Apple;
const tab = (title: string, Icon: IconType) => ({ title, tabBarIcon: ({ color }: { color: any }) => <Icon size={22} color={color} /> });

function XTabs() {
  const { data, stale, reload } = useLoad('handle', async uid => must(await supabase.from('profiles').select('handle').eq('id', uid).single()) as { handle: string | null });
  if (!data) {
    return (
      <SafeAreaView style={{ flex: 1 }}>
        <Screen>
          {stale ? (
            <>
              <Muted>{OFFLINE}</Muted>
              <Btn label="Try again" onPress={reload} />
            </>
          ) : (
            <ActivityIndicator color={lime.accent} style={{ marginTop: 120 }} />
          )}
        </Screen>
      </SafeAreaView>
    );
  }
  if (!data.handle) {
    return (
      <SafeAreaView style={{ flex: 1 }}>
        <OnboardingScreen onDone={reload} />
      </SafeAreaView>
    );
  }
  return (
    <Tabs.Navigator screenOptions={tabOptions(lime, 'Profile')}>
      <Tabs.Screen name="Log" component={ProgressScreen} options={tab('Log', CirclePlus)} />
      <Tabs.Screen name="Analytics" component={AnalyticsScreen} options={tab('Analytics', ChartSpline)} />
      <Tabs.Screen name="Share" component={ShareScreen} options={tab('Share', Share2)} />
      <Tabs.Screen name="Ranks" component={LeaderboardScreen} options={tab('Ranks', Trophy)} />
    </Tabs.Navigator>
  );
}

function FitTabs() {
  return (
    <ThemeProvider value={plates}>
      <Tabs.Navigator screenOptions={tabOptions(plates, 'Me')}>
        <Tabs.Screen name="FitHome" component={FitHomeScreen} options={tab('Home', ChartNoAxesColumn)} />
        <Tabs.Screen name="FitLog" component={FitLogScreen} options={tab('Log', SquarePen)} />
        <Tabs.Screen name="Food" component={FoodScreen} options={tab('Food', Apple)} />
        <Tabs.Screen name="Coach" component={CoachScreen} options={tab('Coach', Dumbbell)} />
      </Tabs.Navigator>
    </ThemeProvider>
  );
}

const FitMe = () => (
  <ThemeProvider value={plates}>
    <MeScreen />
  </ThemeProvider>
);

function Root() {
  const { session, ready } = useSession();
  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: lime.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={lime.accent} />
      </View>
    );
  }
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: lime.bg } }}>
      {session ? (
        <>
          <Stack.Screen name="Chooser" component={ChooserScreen} />
          <Stack.Screen name="X" component={XTabs} />
          <Stack.Screen name="Fit" component={FitTabs} options={{ contentStyle: { backgroundColor: plates.bg } }} />
          <Stack.Screen name="Profile" component={ProfileScreen} options={{ headerShown: true, ...header(lime) }} />
          <Stack.Screen name="Me" component={FitMe} options={{ headerShown: true, ...header(plates) }} />
        </>
      ) : (
        <Stack.Screen name="SignIn" component={SignInScreen} />
      )}
    </Stack.Navigator>
  );
}

const navTheme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: lime.bg } };

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      <AuthProvider>
        <NavigationContainer theme={navTheme}>
          <Root />
        </NavigationContainer>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
