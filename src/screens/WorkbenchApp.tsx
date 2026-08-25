import React, { useEffect, useLayoutEffect } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View, Pressable } from "react-native";
import { Bell, Search, Sparkles } from "lucide-react-native";
import { DashboardScreen } from "@/screens/DashboardScreen";
import { FinanceScreen } from "@/screens/FinanceScreen";
import { LifeScreen } from "@/screens/LifeScreen";
import { PetsScreen } from "@/screens/PetsScreen";
import { SettingsScreen } from "@/screens/SettingsScreen";
import { SearchResultsScreen } from "@/screens/SearchResultsScreen";
import { WorkScreen } from "@/screens/WorkScreen";
import {
  getPageMeta,
  isPetDailyTab,
  matchNavItem,
  navGroups,
  petDailyTabs,
  settingsNavItem,
  workbenchNavItems,
  type WorkbenchNavItem
} from "@/navigation/workbenchNav";
import { theme } from "@/theme";
import { ModuleId } from "@/types/models";
import { generateReminders } from "@/services/reminders";
import { registerPWA } from "@/services/pwa";
import { useWorkbenchStore } from "@/store/useWorkbenchStore";

const NAV_ICON_SIZE = 17;
const NAV_ICON_STROKE = 2;
const SIDEBAR_MIN_WIDTH = 68;
const SIDEBAR_MAX_WIDTH = 76;
const CONTENT_PADDING = 10;

export const WorkbenchApp = () => {
  const selectedModule = useWorkbenchStore((state) => state.selectedModule);
  const setSelectedModule = useWorkbenchStore((state) => state.setSelectedModule);
  const searchQuery = useWorkbenchStore((state) => state.searchQuery);
  const setSearchQuery = useWorkbenchStore((state) => state.setSearchQuery);
  const activeTabs = useWorkbenchStore((state) => state.activeTabs);
  const setActiveTab = useWorkbenchStore((state) => state.setActiveTab);
  const state = useWorkbenchStore();
  const reminders = generateReminders(state);
  const currentTab = activeTabs[selectedModule];
  const activeNav = matchNavItem(selectedModule, currentTab);
  const pageMeta = searchQuery.trim()
    ? { title: "搜索", subtitle: `查找“${searchQuery.trim()}”相关记录`, icon: Search }
    : getPageMeta(selectedModule, currentTab);
  const PageIcon = pageMeta.icon;

  useLayoutEffect(() => {
    if (typeof document === "undefined") {
      return;
    }
    document.getElementById("workbench-sidebar-mq")?.remove();
  }, []);

  useEffect(() => {
    registerPWA();
  }, []);

  const openModule = (moduleId: ModuleId, tab?: string) => {
    if (tab) {
      setActiveTab(moduleId, tab);
    }
    setSelectedModule(moduleId);
    setSearchQuery("");
  };

  const openNavItem = (item: WorkbenchNavItem) => {
    if (item.id === "pet-daily") {
      const nextTab = isPetDailyTab(activeTabs.pets) ? activeTabs.pets : petDailyTabs[0];
      openModule("pets", nextTab);
      return;
    }
    openModule(item.module, item.tab);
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
    <View style={styles.page}>
      <View style={styles.shell}>
        <View nativeID="workbench-sidebar" style={styles.sidebar}>
          <ScrollView style={styles.navScroll} contentContainerStyle={styles.navScrollContent} showsVerticalScrollIndicator={false}>
            {navGroups.map((group) => (
              <View key={group.id} style={styles.navGroup}>
                <Text style={styles.navGroupLabel}>{group.label}</Text>
                {workbenchNavItems
                  .filter((item) => item.group === group.id)
                  .map((item) => {
                    const Icon = item.icon;
                    const active = activeNav?.id === item.id;
                    return (
                      <Pressable
                        key={item.id}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        onPress={() => openNavItem(item)}
                        style={[styles.navItem, active && styles.navItemActive]}
                      >
                        <View style={[styles.navActiveBar, active && styles.navActiveBarOn]} />
                        <Icon
                          size={NAV_ICON_SIZE}
                          color={active ? theme.color.roseText : theme.color.cocoaSoft}
                          strokeWidth={NAV_ICON_STROKE}
                        />
                        <Text style={[styles.navText, active && styles.navTextActive]} numberOfLines={1}>
                          {item.label}
                        </Text>
                      </Pressable>
                    );
                  })}
              </View>
            ))}
          </ScrollView>

          <View style={styles.sidebarFooter}>
            {(() => {
              const Icon = settingsNavItem.icon;
              const active = selectedModule === "settings";
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => openModule("settings")}
                  style={[styles.navItem, active && styles.navItemActive]}
                >
                  <View style={[styles.navActiveBar, active && styles.navActiveBarOn]} />
                  <Icon
                    size={NAV_ICON_SIZE}
                    color={active ? theme.color.roseText : theme.color.cocoaSoft}
                    strokeWidth={NAV_ICON_STROKE}
                  />
                  <Text style={[styles.navText, active && styles.navTextActive]}>设置</Text>
                </Pressable>
              );
            })()}
          </View>

          <View pointerEvents="none" style={styles.sidebarDecor}>
            <Sparkles size={12} color="rgba(247, 175, 201, 0.35)" strokeWidth={2} />
            <Sparkles size={9} color="rgba(246, 201, 109, 0.28)" strokeWidth={2} />
          </View>
        </View>

        <View style={styles.main}>
          <View style={styles.topbar}>
            <View style={styles.topbarTitleRow}>
              <View style={styles.pageIconWrap}>
                <PageIcon size={18} color={theme.color.roseText} />
              </View>
              <View style={styles.titleTextWrap}>
                <Text style={styles.pageTitle} numberOfLines={1}>{pageMeta.title}</Text>
                <Text style={styles.pageSubtitle} numberOfLines={2}>{pageMeta.subtitle}</Text>
              </View>
            </View>
            <View style={styles.topActions}>
              <View style={styles.searchBox}>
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
                  setSearchQuery("");
                }}
                style={({ pressed }) => [styles.reminderBadge, pressed && styles.pressed]}
              >
                <Bell size={17} color={theme.color.roseText} />
                {reminders.length ? <Text style={styles.reminderText}>{reminders.length}</Text> : null}
              </Pressable>
            </View>
          </View>

          <ScrollView style={styles.mainScroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            {renderScreen()}
          </ScrollView>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  page: {
    backgroundColor: theme.color.cream,
    flex: 1,
    width: "100%"
  },
  shell: {
    flex: 1,
    flexDirection: "row",
    minHeight: 0,
    width: "100%"
  },
  sidebar: {
    backgroundColor: "rgba(255, 248, 230, 0.42)",
    display: "flex",
    flexDirection: "column",
    flexGrow: 0,
    flexShrink: 0,
    gap: 2,
    maxWidth: SIDEBAR_MAX_WIDTH,
    minHeight: 0,
    minWidth: SIDEBAR_MIN_WIDTH,
    paddingBottom: 4,
    paddingHorizontal: 2,
    paddingTop: 6,
    width: "17%"
  },
  navScroll: {
    flex: 1,
    minHeight: 0
  },
  navScrollContent: {
    gap: 0,
    paddingBottom: 4,
    paddingTop: 0
  },
  navGroup: {
    gap: 0,
    marginBottom: 8,
    paddingTop: 0
  },
  navGroupLabel: {
    color: theme.color.cocoaSoft,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.3,
    marginBottom: 3,
    opacity: 0.72,
    paddingHorizontal: 3
  },
  navItem: {
    alignItems: "center",
    borderRadius: 8,
    flexDirection: "row",
    gap: 4,
    marginHorizontal: 1,
    minHeight: 42,
    overflow: "hidden",
    paddingHorizontal: 3,
    paddingVertical: 9,
    position: "relative"
  },
  navItemActive: {
    backgroundColor: "rgba(255, 216, 231, 0.32)"
  },
  navActiveBar: {
    backgroundColor: "transparent",
    borderRadius: 0,
    bottom: 8,
    left: 0,
    position: "absolute",
    top: 8,
    width: 3
  },
  navActiveBarOn: {
    backgroundColor: theme.color.blushDeep
  },
  navText: {
    color: theme.color.cocoa,
    flex: 1,
    fontSize: 13,
    fontWeight: "700"
  },
  navTextActive: {
    color: theme.color.roseText,
    fontWeight: "900"
  },
  sidebarFooter: {
    borderTopColor: "rgba(242, 221, 198, 0.45)",
    borderTopWidth: 1,
    paddingTop: 4
  },
  sidebarDecor: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
    opacity: 0.45,
    paddingBottom: 2,
    paddingTop: 2
  },
  main: {
    backgroundColor: theme.color.cream,
    flex: 1,
    minHeight: 0,
    minWidth: 0
  },
  mainScroll: {
    flex: 1
  },
  topbar: {
    alignItems: "center",
    backgroundColor: "rgba(255, 248, 230, 0.88)",
    borderBottomColor: "rgba(242, 221, 198, 0.55)",
    borderBottomWidth: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    justifyContent: "space-between",
    paddingHorizontal: CONTENT_PADDING,
    paddingVertical: 8
  },
  topbarTitleRow: {
    alignItems: "center",
    flexDirection: "row",
    flexGrow: 1,
    flexShrink: 1,
    gap: 8,
    minWidth: 120
  },
  pageIconWrap: {
    alignItems: "center",
    backgroundColor: theme.color.blush,
    borderColor: theme.color.blushDeep,
    borderRadius: 10,
    borderWidth: 1,
    height: 32,
    justifyContent: "center",
    width: 32
  },
  titleTextWrap: {
    flex: 1,
    minWidth: 0
  },
  pageTitle: {
    color: theme.color.cocoa,
    fontSize: 19,
    fontWeight: "900"
  },
  pageSubtitle: {
    color: theme.color.roseText,
    fontSize: 11,
    lineHeight: 15,
    marginTop: 1
  },
  topActions: {
    alignItems: "center",
    flexDirection: "row",
    flexGrow: 1,
    flexShrink: 1,
    gap: 8,
    minWidth: 120
  },
  searchBox: {
    alignItems: "center",
    backgroundColor: theme.color.white,
    borderColor: theme.color.line,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    flex: 1,
    flexDirection: "row",
    gap: 6,
    minWidth: 0,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  searchInput: {
    color: theme.color.cocoa,
    flex: 1,
    fontSize: 16,
    minWidth: 80
  },
  reminderBadge: {
    alignItems: "center",
    backgroundColor: theme.color.blush,
    borderColor: theme.color.blushDeep,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    flexDirection: "row",
    flexShrink: 0,
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    width: 52
  },
  reminderText: {
    color: theme.color.roseText,
    fontWeight: "900"
  },
  content: {
    padding: CONTENT_PADDING,
    paddingBottom: 28
  },
  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.99 }]
  }
});
