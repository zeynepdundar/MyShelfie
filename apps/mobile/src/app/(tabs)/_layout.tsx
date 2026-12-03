import { Tabs } from "expo-router";

import { AccountTabIcon, GoalTabIcon, LibraryTabIcon, TreasuresTabIcon } from "@/components/TabIcons";
import { useI18n } from "@/i18n";
import { colors, fonts } from "@/theme";

export default function TabsLayout() {
  const { t } = useI18n();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: "transparent" },
        tabBarActiveTintColor: colors.yellow400,
        tabBarInactiveTintColor: colors.textOnDarkMuted,
        tabBarLabelStyle: { fontFamily: fonts.sansMedium, fontSize: 11 },
        /* Bordo sekme çubuğu (web › sol menü): krem ikonlar, seçili sekme altın */
        tabBarStyle: {
          position: "absolute",
          borderTopColor: "transparent",
          backgroundColor: colors.burgundy,
          elevation: 0,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t("tabs.library"),
          tabBarIcon: ({ focused }) => <LibraryTabIcon focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="goal"
        options={{
          title: t("tabs.goal"),
          tabBarIcon: ({ focused }) => <GoalTabIcon focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="treasures"
        options={{
          title: t("tabs.treasures"),
          tabBarIcon: ({ focused }) => <TreasuresTabIcon focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: t("tabs.account"),
          tabBarIcon: ({ focused }) => <AccountTabIcon focused={focused} />,
        }}
      />
    </Tabs>
  );
}
