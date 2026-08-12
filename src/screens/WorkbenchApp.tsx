import React, { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View, Pressable } from "react-native";
import {
  Bell,
  BriefcaseBusiness,
  HeartPulse,
  LayoutDashboard,
  Menu,
  PawPrint,
  Search,
  Settings,
  Sparkles,
  WalletCards,
  X
} from "lucide-react-native";
import { DashboardScreen } from "@/screens/DashboardScreen";
import { FinanceScreen } from "@/screens/FinanceScreen";
import { LifeScreen } from "@/screens/LifeScreen";
import { PetsScreen } from "@/screens/PetsScreen";
import { SettingsScreen } from "@/screens/SettingsScreen";
import { SearchResultsScreen } from "@/screens/SearchResultsScreen";
import { WorkScreen } from "@/screens/WorkScreen";
import { theme, moduleAccents, softShadow } from "@/theme";
import { ModuleId } from "@/types/models";
import { friendlyDate } from "@/utils/date";
import { generateReminders } from "@/services/reminders";
import { registerPWA } from "@/services/pwa";
import { useWorkbenchStore } from "@/store/useWorkbenchStore";

const navItems: Array<{ id: ModuleId; label: string; subtitle: string; icon: React.ComponentType<any> }> = [
  { id: "dashboard", label: "首页", subtitle: "今日总览", icon: LayoutDashboard },
  { id: "life", label: "生活记录", subtitle: "健康与仪式感", icon: HeartPulse },
  { id: "pets", label: "养宠记录", subtitle: "多宠物档案", icon: PawPrint },
  { id: "finance", label: "经济记录", subtitle: "账本与预算", icon: WalletCards },
  { id: "work", label: "工作记录", subtitle: "排班待办资讯", icon: BriefcaseBusiness },
  { id: "settings", label: "设置", subtitle: "偏好与隐私", icon: Settings }
];

const moduleTitle: Record<ModuleId, string> = {
  dashboard: "个人工作台",
  life: "个人生活记录",
  pets: "养宠记录",
  finance: "经济记录",
  work: "工作记录",
  settings: "设置与数据隐私"
};

export const WorkbenchApp = () => {
  if (typeof window !== "undefined") {
    window.__PERSONAL_WORKBENCH_MARK__?.("app-render");
  }

  const { width } = useWindowDimensions();
  const mobile = width < 760;
  const compact = width < 1040 && !mobile;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const selectedModule = useWorkbenchStore((state) => state.selectedModule);
  const setSelectedModule = useWorkbenchStore((state) => state.setSelectedModule);
  const searchQuery = useWorkbenchStore((state) => state.searchQuery);
  const setSearchQuery = useWorkbenchStore((state) => state.setSearchQuery);
  const state = useWorkbenchStore();
  const reminders = generateReminders(state);

  useEffect(() => {
    window.__PERSONAL_WORKBENCH_MARK__?.("app-mounted");
    registerPWA();
  }, []);

  const selectModule = (moduleId: ModuleId) => {
    setSelectedModule(moduleId);
    setMobileMenuOpen(false);
  };

  const renderScreen = () => {
    const trimmedQuery = searchQuery.trim();
    if (trimmedQuery) {
      return <SearchResultsScreen query={trimmedQuery} />;
    }

    switch (selectedModule) {
      case "life":
        return <LifeScreen />;
      case "pets":
        return <PetsScreen />;
      case "finance":
        return <FinanceScreen />;
      case "work":
        return <WorkScreen />;
      case "settings":
        return <SettingsScreen />;
      default:
        return <DashboardScreen reminders={reminders} />;
    }
  };

  return (
    <View style={[styles.root, mobile && styles.rootMobile]}>
      {!mobile ? (
      <View style={[styles.sidebar, compact && styles.sidebarCompact]}>
        <View style={styles.logoBox}>
          <View style={styles.logoMark}>
            <Sparkles size={22} color={theme.color.roseText} />
          </View>
          {!compact ? (
            <View>
              <Text style={styles.logoTitle}>星星人工作台</Text>
              <Text style={styles.logoSubtitle}>温柔记录每一天</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.navList}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = selectedModule === item.id;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                onPress={() => selectModule(item.id)}
                style={[styles.navItem, active && styles.navItemActive, compact && styles.navItemCompact]}
              >
                <View style={[styles.navIcon, { backgroundColor: moduleAccents[item.id] }]}>
                  <Icon size={19} color={theme.color.cocoa} />
                </View>
                {!compact ? (
                  <View style={styles.navTextWrap}>
                    <Text style={[styles.navText, active && styles.navTextActive]}>{item.label}</Text>
                    <Text style={styles.navSubtext}>{item.subtitle}</Text>
                  </View>
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </View>
      ) : null}

      <View style={[styles.main, mobile && styles.mainMobile]}>
        <View style={[styles.topbar, mobile && styles.topbarMobile]}>
          <View style={styles.topbarTitleRow}>
            {mobile ? (
              <Pressable accessibilityRole="button" accessibilityLabel="打开导航菜单" onPress={() => setMobileMenuOpen(true)} style={styles.menuButton}>
                <Menu size={21} color={theme.color.cocoa} />
              </Pressable>
            ) : null}
            <View style={styles.titleTextWrap}>
            <Text style={styles.pageTitle}>{moduleTitle[selectedModule]}</Text>
            <Text style={styles.pageSubtitle} numberOfLines={mobile ? 1 : 2}>{friendlyDate()} · 奶黄、奶白和浅粉的小宇宙</Text>
            </View>
          </View>
          <View style={[styles.topActions, mobile && styles.topActionsMobile]}>
            <View style={[styles.searchBox, mobile && styles.searchBoxMobile]}>
              <Search size={16} color={theme.color.cocoaSoft} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="搜索记录、待办、账单"
                placeholderTextColor={theme.color.cocoaSoft}
                style={styles.searchInput}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="查看提醒设置"
              hitSlop={4}
              onPress={() => {
                state.setActiveTab("settings", "提醒");
                setSelectedModule("settings");
              }}
              style={({ pressed }) => [styles.reminderBadge, pressed && styles.pressed]}
            >
              <Bell size={17} color={theme.color.roseText} />
              <Text style={styles.reminderText}>{reminders.length}</Text>
            </Pressable>
          </View>
        </View>

        <ScrollView contentContainerStyle={[styles.content, mobile && styles.contentMobile]} showsVerticalScrollIndicator={false}>
          {renderScreen()}
        </ScrollView>
      </View>

      {mobile && mobileMenuOpen ? (
        <View style={styles.drawerShade}>
          <Pressable style={styles.drawerBackdrop} onPress={() => setMobileMenuOpen(false)} />
          <View style={styles.drawer}>
            <View style={styles.drawerHeader}>
              <View style={styles.logoBox}>
                <View style={styles.logoMark}>
                  <Sparkles size={21} color={theme.color.roseText} />
                </View>
                <View>
                  <Text style={styles.logoTitle}>星星人工作台</Text>
                  <Text style={styles.logoSubtitle}>添加到主屏幕后像 App 一样打开</Text>
                </View>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="关闭导航菜单" onPress={() => setMobileMenuOpen(false)} style={styles.menuButton}>
                <X size={20} color={theme.color.cocoa} />
              </Pressable>
            </View>
            <View style={styles.navList}>
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = selectedModule === item.id;
                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    onPress={() => selectModule(item.id)}
                    style={[styles.navItem, active && styles.navItemActive]}
                  >
                    <View style={[styles.navIcon, { backgroundColor: moduleAccents[item.id] }]}>
                      <Icon size={19} color={theme.color.cocoa} />
                    </View>
                    <View style={styles.navTextWrap}>
                      <Text style={[styles.navText, active && styles.navTextActive]}>{item.label}</Text>
                      <Text style={styles.navSubtext}>{item.subtitle}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      ) : null}

      {mobile ? (
        <View style={styles.mobileNav}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = selectedModule === item.id;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                onPress={() => selectModule(item.id)}
                style={[styles.mobileNavItem, active && styles.mobileNavItemActive]}
              >
                <Icon size={19} color={active ? theme.color.roseText : theme.color.cocoaSoft} />
                <Text style={[styles.mobileNavText, active && styles.mobileNavTextActive]} numberOfLines={1}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    backgroundColor: theme.color.cream,
    flex: 1,
    flexDirection: "row"
  },
  rootMobile: {
    flexDirection: "column"
  },
  sidebar: {
    backgroundColor: "rgba(255, 254, 250, 0.9)",
    borderRightColor: theme.color.line,
    borderRightWidth: 1,
    gap: theme.spacing.xl,
    padding: theme.spacing.lg,
    width: 260
  },
  sidebarCompact: {
    alignItems: "center",
    paddingHorizontal: 10,
    width: 76
  },
  logoBox: {
    alignItems: "center",
    flexDirection: "row",
    gap: theme.spacing.md
  },
  logoMark: {
    alignItems: "center",
    backgroundColor: theme.color.blush,
    borderColor: theme.color.blushDeep,
    borderRadius: 18,
    borderWidth: 1,
    height: 46,
    justifyContent: "center",
    width: 46,
    ...softShadow
  },
  logoTitle: {
    color: theme.color.cocoa,
    fontSize: 18,
    fontWeight: "900"
  },
  logoSubtitle: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.small,
    marginTop: 2
  },
  navList: {
    gap: theme.spacing.sm
  },
  navItem: {
    alignItems: "center",
    borderColor: "transparent",
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    flexDirection: "row",
    gap: theme.spacing.md,
    padding: theme.spacing.sm
  },
  navItemActive: {
    backgroundColor: theme.color.cream,
    borderColor: theme.color.creamDeep
  },
  navItemCompact: {
    justifyContent: "center",
    paddingHorizontal: 6
  },
  navIcon: {
    alignItems: "center",
    borderRadius: 14,
    height: 38,
    justifyContent: "center",
    width: 38
  },
  navTextWrap: {
    flex: 1
  },
  navText: {
    color: theme.color.cocoa,
    fontSize: theme.text.body,
    fontWeight: "800"
  },
  navTextActive: {
    color: theme.color.roseText
  },
  navSubtext: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.tiny,
    marginTop: 2
  },
  main: {
    flex: 1,
    minWidth: 0
  },
  mainMobile: {
    width: "100%"
  },
  topbar: {
    alignItems: "center",
    backgroundColor: "rgba(255, 248, 230, 0.9)",
    borderBottomColor: theme.color.line,
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: theme.spacing.lg,
    justifyContent: "space-between",
    paddingHorizontal: theme.spacing.xl,
    paddingVertical: theme.spacing.lg
  },
  topbarMobile: {
    alignItems: "stretch",
    flexDirection: "column",
    gap: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.md
  },
  topbarTitleRow: {
    alignItems: "center",
    flexDirection: "row",
    flex: 1,
    gap: theme.spacing.sm,
    minWidth: 0
  },
  titleTextWrap: {
    flex: 1,
    minWidth: 0
  },
  menuButton: {
    alignItems: "center",
    backgroundColor: theme.color.white,
    borderColor: theme.color.line,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    height: 44,
    justifyContent: "center",
    width: 44
  },
  pageTitle: {
    color: theme.color.cocoa,
    fontSize: theme.text.display,
    fontWeight: "900"
  },
  pageSubtitle: {
    color: theme.color.roseText,
    fontSize: theme.text.small,
    marginTop: 4
  },
  topActions: {
    alignItems: "center",
    flexDirection: "row",
    gap: theme.spacing.sm
  },
  topActionsMobile: {
    alignItems: "stretch",
    width: "100%"
  },
  searchBox: {
    alignItems: "center",
    backgroundColor: theme.color.white,
    borderColor: theme.color.line,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    minWidth: 230,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  searchBoxMobile: {
    flex: 1,
    minWidth: 0
  },
  searchInput: {
    color: theme.color.cocoa,
    flex: 1,
    fontSize: theme.text.body,
    minWidth: 110
  },
  reminderBadge: {
    alignItems: "center",
    backgroundColor: theme.color.blush,
    borderColor: theme.color.blushDeep,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    flexDirection: "row",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 10
  },
  reminderText: {
    color: theme.color.roseText,
    fontWeight: "900"
  },
  content: {
    padding: theme.spacing.xl,
    paddingBottom: 48
  },
  contentMobile: {
    padding: theme.spacing.md,
    paddingBottom: 112
  },
  drawerShade: {
    bottom: 0,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
    zIndex: 20
  },
  drawerBackdrop: {
    backgroundColor: "rgba(91,70,54,0.22)",
    bottom: 0,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0
  },
  drawer: {
    backgroundColor: theme.color.white,
    borderRightColor: theme.color.line,
    borderRightWidth: 1,
    bottom: 0,
    gap: theme.spacing.lg,
    left: 0,
    maxWidth: 340,
    padding: theme.spacing.lg,
    position: "absolute",
    top: 0,
    width: "86%"
  },
  drawerHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: theme.spacing.md
  },
  mobileNav: {
    alignItems: "center",
    backgroundColor: "rgba(255, 254, 250, 0.96)",
    borderTopColor: theme.color.line,
    borderTopWidth: 1,
    bottom: 0,
    flexDirection: "row",
    gap: 4,
    justifyContent: "space-around",
    left: 0,
    paddingBottom: 10,
    paddingHorizontal: 6,
    paddingTop: 8,
    position: "absolute",
    right: 0,
    zIndex: 10
  },
  mobileNavItem: {
    alignItems: "center",
    borderRadius: theme.radius.md,
    flex: 1,
    gap: 3,
    justifyContent: "center",
    minHeight: 58,
    paddingHorizontal: 2
  },
  mobileNavItemActive: {
    backgroundColor: theme.color.cream
  },
  mobileNavText: {
    color: theme.color.cocoaSoft,
    fontSize: 10,
    fontWeight: "800",
    maxWidth: 54
  },
  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.99 }]
  },
  mobileNavTextActive: {
    color: theme.color.roseText
  }
});
