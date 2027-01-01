import React, { useMemo } from 'react';
import { ActivityIndicator, StatusBar, Text, View } from 'react-native';
import { DarkTheme, NavigationContainer, useNavigation } from '@react-navigation/native';
import { BottomTabBar, createBottomTabNavigator, type BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { HeaderHeightContext } from '@react-navigation/elements';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AuthProvider, useSession } from './src/auth';
import { OFFLINE, must, useLoad } from './src/data';
import { Avatar, useMe } from './src/avatar';
import { Apple, ChartNoAxesColumn, ChartSpline, Dumbbell, Share2, Trophy } from './src/icons';
import { WithLogPlate } from './src/log-plate';
import { CrossingProvider } from './src/crossing';
import { ProductProvider, ProductSwitch, useProduct, type Product } from './src/product';
import { ChooserScreen } from './src/screens/Chooser';
import { SignInScreen } from './src/screens/SignIn';
import { AnalyticsScreen } from './src/screens/analytics';
import { CoachScreen } from './src/screens/coach';
import { CreatorScreen } from './src/screens/creator';
import { FitHomeScreen } from './src/screens/fit-home';
import { LogDayScreen } from './src/screens/fit-log';
import { AddFoodScreen, FoodScreen } from './src/screens/food';
import { LeaderboardScreen } from './src/screens/leaderboard';
import { MeScreen } from './src/screens/me';
import { ProfileScreen } from './src/screens/profile';
import { OnboardingScreen, ShareScreen } from './src/screens/x';
import { LogTotalScreen } from './src/screens/x-log';
import { supabase } from './src/supabase';
import { ThemeProvider, race, plates, type Theme } from './src/theme';
import { Tour } from './src/tour';
import { Rail } from './src/rail';
import { BAR, Btn, IconBtn, Muted, PageBar, Screen, useLayout } from './src/ui';

const Stack = createNativeStackNavigator();
const Tabs = createBottomTabNavigator();
const Products = createBottomTabNavigator();

const header = (t: Theme) => ({
  headerStyle: { backgroundColor: t.bg },
  headerTintColor: t.text,
  headerTitleStyle: { fontFamily: t.bold, fontSize: 18 },
  // The switch and the title share one row, so the title keeps its size at large text settings.
  headerTitleAllowFontScaling: false,
  headerShadowVisible: false,
});

/** Your photo opens your account. */
function Me({ theme }: { theme: Theme }) {
  const me = useMe();
  return <View style={{ borderRadius: 19, borderWidth: 1, borderColor: theme.line }}><Avatar src={me?.avatar_url ?? null} name={me?.display_name || me?.handle || ''} size={34} theme={theme} /></View>;
}

/** Every tab's first row: switch product on the left, open the account on the right. It scrolls away with the page. */
function TopBar({ on, theme: t, account, page, navigation }: { on: Product; theme: Theme; account: string; page?: string; navigation: any }) {
  const { left, right } = useSafeAreaInsets();
  return (
    <View style={{ height: BAR, paddingLeft: left, paddingRight: right, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <ProductSwitch on={on} theme={t} page={page} onPick={p => navigation.navigate(p)} />
      <IconBtn label="Profile" onPress={() => navigation.navigate(account)}>
        <Me theme={t} />
      </IconBtn>
    </View>
  );
}

/** Tabs for one product. */
const tabOptions = (t: Theme, rail: boolean) => ({
  headerShown: false,
  // Wide and short windows have the rail instead of a top bar and a tab bar.
  tabBarPosition: rail ? ('left' as const) : ('bottom' as const),
  tabBarHideOnKeyboard: true,
  tabBarStyle: { backgroundColor: t.bg, borderTopColor: t.line },
  tabBarActiveTintColor: t.accent,
  tabBarInactiveTintColor: t.muted,
});

type IconType = typeof Apple;
type LabelProps = { color: any; position: 'below-icon' | 'beside-icon'; children: string };
const tab = (t: Theme, title: string, Icon: IconType) => ({
  title,
  tabBarAccessibilityLabel: title,
  // Grows with the system text size until four labels would no longer fit.
  tabBarLabel: ({ color, position, children }: LabelProps) => (
    <Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={{ color, fontFamily: t.bold, fontSize: 11, marginLeft: position === 'beside-icon' ? 12 : 0 }}>{children}</Text>
  ),
  tabBarIcon: ({ color }: { color: any }) => <Icon size={22} color={color} />,
});

/** X before its tabs exist (loading, offline, no handle yet). Keeps the switch in the same place. */
function XFrame({ children }: { children: React.ReactNode }) {
  const navigation = useNavigation<any>();
  const { top } = useSafeAreaInsets();
  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: race.bg }}>
      <View style={{ height: top + BAR, paddingTop: top, flexDirection: 'row', alignItems: 'center' }}>
        <ProductSwitch on="X" theme={race} onPick={p => navigation.navigate(p)} />
      </View>
      <HeaderHeightContext.Provider value={top + BAR}>{children}</HeaderHeightContext.Provider>
    </SafeAreaView>
  );
}

/** Home and every X tab carry the log button in the corner. */
const xBar = (p: BottomTabBarProps) => (p.descriptors[p.state.routes[p.state.index].key].options.tabBarPosition === 'left' ? <Rail {...p} on="X" theme={race} account="Profile" /> : <BottomTabBar {...p} />);
const fitBar = (p: BottomTabBarProps) => (p.descriptors[p.state.routes[p.state.index].key].options.tabBarPosition === 'left' ? <Rail {...p} on="Fit" theme={plates} account="Me" /> : <BottomTabBar {...p} />);
type TabLayout = { children: React.ReactNode; route: { name: string }; navigation: any };
function XTab({ children, route, navigation }: TabLayout) {
  const { rail } = useLayout();
  // X names the open page under the logo, as on the website.
  const bar = useMemo(() => (rail ? null : <TopBar on="X" theme={race} account="Profile" page={route.name} navigation={navigation} />), [rail, route.name, navigation]);
  return <PageBar.Provider value={bar}><WithLogPlate on="X">{children}</WithLogPlate></PageBar.Provider>;
}
function FitTab({ children, route, navigation }: TabLayout) {
  const { rail } = useLayout();
  const bar = useMemo(() => (rail ? null : <TopBar on="Fit" theme={plates} account="Me" navigation={navigation} />), [rail, navigation]);
  // The button would cover a meal's "+" on Food, and Send on Coach.
  return <PageBar.Provider value={bar}><WithLogPlate on="Fit" bare={route.name !== 'Home'}>{children}</WithLogPlate></PageBar.Provider>;
}
const xLayout = (p: TabLayout) => <XTab {...p} />;
const fitLayout = (p: TabLayout) => <FitTab {...p} />;

function XTabs() {
  const { rail } = useLayout();
  const { data, stale, reload } = useLoad('handle', async uid => must(await supabase.from('profiles').select('handle').eq('id', uid).single()) as { handle: string | null });
  if (!data) {
    return (
      <XFrame>
        <Screen>
          {stale ? (
            <>
              <Muted>{OFFLINE}</Muted>
              <Btn label="Try again" onPress={reload} />
            </>
          ) : (
            <ActivityIndicator color={race.accent} style={{ marginTop: 120 }} />
          )}
        </Screen>
      </XFrame>
    );
  }
  if (!data.handle) {
    return (
      <XFrame>
        <OnboardingScreen onDone={reload} />
      </XFrame>
    );
  }
  return (
    <Tabs.Navigator tabBar={xBar} screenOptions={tabOptions(race, rail)} screenLayout={xLayout}>
      <Tabs.Screen name="Analytics" component={AnalyticsScreen} options={tab(race, 'Analytics', ChartSpline)} />
      <Tabs.Screen name="Ranks" component={LeaderboardScreen} options={tab(race, 'Ranks', Trophy)} />
      <Tabs.Screen name="Share" component={ShareScreen} options={tab(race, 'Share', Share2)} />
    </Tabs.Navigator>
  );
}

function FitTabs() {
  const { rail } = useLayout();
  return (
    <ThemeProvider value={plates}>
      <Tabs.Navigator tabBar={fitBar} screenOptions={tabOptions(plates, rail)} screenLayout={fitLayout}>
        <Tabs.Screen name="FitHome" component={FitHomeScreen} options={tab(plates, 'Home', ChartNoAxesColumn)} />
        <Tabs.Screen name="Food" component={FoodScreen} options={tab(plates, 'Food', Apple)} />
        <Tabs.Screen name="Coach" component={CoachScreen} options={tab(plates, 'Coach', Dumbbell)} />
      </Tabs.Navigator>
    </ThemeProvider>
  );
}

const inFit = (Screen_: React.ComponentType) => () => (
  <ThemeProvider value={plates}>
    <Screen_ />
  </ThemeProvider>
);
const FitMe = inFit(MeScreen);
const FitDay = inFit(LogDayScreen);
const FitAddFood = inFit(AddFoodScreen);

const noTabBar = () => null;
/** Both products stay mounted side by side, so switching keeps the open tab and anything half typed. */
function Main() {
  const { product, choose } = useProduct();
  return (
    <>
    <Products.Navigator
      initialRouteName={product ?? 'X'}
      backBehavior="none"
      tabBar={noTabBar}
      screenOptions={{ headerShown: false }}
      screenListeners={({ route }) => ({ focus: () => choose(route.name as Product) })}>
      <Products.Screen name="X" component={XTabs} options={{ sceneStyle: { backgroundColor: race.bg } }} />
      <Products.Screen name="Fit" component={FitTabs} options={{ sceneStyle: { backgroundColor: plates.bg } }} />
    </Products.Navigator>
    <Tour offer={product === 'X'} />
    </>
  );
}

/** Account screens keep the back arrow on the left, so the switch sits on the right. */
const accountOptions = (t: Theme, on: Product | null) => ({ navigation }: { navigation: any }) => ({
  ...header(t),
  headerShown: true,
  headerRight: () => <ProductSwitch on={on ?? 'X'} theme={t} onPick={p => navigation.popTo('Main', { screen: p })} />,
});

function Root() {
  const { session, ready: signedIn } = useSession();
  const { product, ready: chosen } = useProduct();
  if (!signedIn || !chosen) {
    return (
      <View style={{ flex: 1, backgroundColor: race.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={race.accent} />
      </View>
    );
  }
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: race.bg } }}>
      {!session ? (
        <Stack.Screen name="SignIn" component={SignInScreen} />
      ) : !product ? (
        <Stack.Screen name="Chooser" component={ChooserScreen} />
      ) : (
        <>
          <Stack.Screen name="Main" component={Main} />
          <Stack.Screen name="Profile" component={ProfileScreen} options={accountOptions(race, product)} />
          <Stack.Screen name="Creator" component={CreatorScreen} options={accountOptions(race, product)} />
          <Stack.Screen name="Me" component={FitMe} options={accountOptions(plates, product)} />
          <Stack.Screen name="LogTotal" component={LogTotalScreen} options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="LogDay" component={FitDay} options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="AddFood" component={FitAddFood} options={{ ...header(plates), headerShown: true, title: 'Add food', animation: 'slide_from_right' }} />
        </>
      )}
    </Stack.Navigator>
  );
}

const navTheme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: race.bg } };

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      <AuthProvider>
        <ProductProvider>
          <CrossingProvider>
            <NavigationContainer theme={navTheme}>
              <Root />
            </NavigationContainer>
          </CrossingProvider>
        </ProductProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
