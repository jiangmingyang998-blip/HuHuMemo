import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, TextStyle, View } from "react-native";
import { CalendarDays, Dumbbell, Newspaper, PawPrint, Shirt, Sparkles, Utensils } from "lucide-react-native";
import { Card, MiniBarChart, Pill, ProgressBar, ScreenScroll, SectionTitle, SoftButton, StatCard } from "@/components/ui";
import { useWorkbenchStore } from "@/store/useWorkbenchStore";
import { theme } from "@/theme";
import { ModuleId, ReminderInstance } from "@/types/models";
import { friendlyDate, todayISO } from "@/utils/date";
import {
  bucketUsage,
  mealCaloriesForDate,
  money,
  monthlyShiftSummary,
  savingGoalProgress,
  todoBuckets,
  weightProgress
} from "@/utils/stats";
import { hasWeightGoal, isWeatherConfigured } from "@/utils/dataState";

const webTextWrap = {
  wordBreak: "break-all"
} as unknown as TextStyle;

let demoBannerVisibleInRuntime = false;
const demoBannerSessionKey = "personal-workbench:demo-banner-visible";

const readDemoBannerSessionVisible = () => {
  if (typeof window === "undefined") return false;
  return window.sessionStorage.getItem(demoBannerSessionKey) === "1";
};

const setDemoBannerSessionVisible = (visible: boolean) => {
  if (typeof window === "undefined") return;
  if (visible) {
    window.sessionStorage.setItem(demoBannerSessionKey, "1");
    return;
  }
  window.sessionStorage.removeItem(demoBannerSessionKey);
};

const useStoreHydrated = () => {
  const [hydrated, setHydrated] = useState(() => useWorkbenchStore.persist.hasHydrated());

  useEffect(() => {
    if (useWorkbenchStore.persist.hasHydrated()) {
      setHydrated(true);
      return undefined;
    }

    return useWorkbenchStore.persist.onFinishHydration(() => {
      setHydrated(true);
    });
  }, []);

  return hydrated;
};

export const DashboardScreen = ({ reminders }: { reminders: ReminderInstance[] }) => {
  const state = useWorkbenchStore();
  const storeHydrated = useStoreHydrated();
  const today = todayISO();
  const weight = weightProgress(state.weightGoal, state.weightRecords);
  const weatherReady = isWeatherConfigured(state.weather);
  const calories = mealCaloriesForDate(state.mealRecords, today);
  const todos = todoBuckets(state.todos);
  const currentGoal = state.savingGoals.find((goal) => goal.status === "active");
  const goalProgress = currentGoal ? savingGoalProgress(currentGoal) : undefined;
  const budget = state.budgetBuckets[0] ? bucketUsage(state.budgetBuckets[0], state.transactions) : undefined;
  const shiftSummary = monthlyShiftSummary(state.shifts, state.settings.defaultHourlyRate);
  const todayShift = state.shifts.find((shift) => shift.date === today);
  const trainingToday = state.trainingRecords.find((item) => item.trainingDate === today);
  const latestNews = state.newsBriefs[0];
  const [showDemoBanner, setShowDemoBanner] = useState(
    () => demoBannerVisibleInRuntime || readDemoBannerSessionVisible()
  );
  const demoBannerOpenedRef = useRef(false);
  const shouldShowFirstDemoBanner =
    storeHydrated && state.settings.demoDataEnabled !== false && !state.settings.demoDataNoticeSeen;
  const goTo = (moduleId: ModuleId, tab?: string) => {
    if (tab) {
      state.setActiveTab(moduleId, tab);
    }
    state.setSelectedModule(moduleId);
  };

  useEffect(() => {
    if (!shouldShowFirstDemoBanner || demoBannerOpenedRef.current) return;
    demoBannerOpenedRef.current = true;
    demoBannerVisibleInRuntime = true;
    setDemoBannerSessionVisible(true);
    setShowDemoBanner(true);
  }, [shouldShowFirstDemoBanner]);

  useEffect(() => {
    if (!showDemoBanner || state.settings.demoDataNoticeSeen) return;
    state.markDemoDataNoticeSeen();
  }, [showDemoBanner, state]);

  const hideDemoBanner = () => {
    demoBannerVisibleInRuntime = false;
    setDemoBannerSessionVisible(false);
    setShowDemoBanner(false);
  };

  return (
    <ScreenScroll>
      {showDemoBanner ? (
        <DemoDataBanner
          onStart={() => {
            state.clearDemoData();
            hideDemoBanner();
          }}
          onBackup={() => {
            state.markDemoDataNoticeSeen();
            hideDemoBanner();
            goTo("settings", "隐私");
          }}
          onDismiss={() => {
            state.markDemoDataNoticeSeen();
            hideDemoBanner();
          }}
        />
      ) : null}

      <View style={styles.heroGrid}>
        <Card style={styles.heroCard} tone="yellow">
          <View style={styles.heroTop}>
            <Pill tone="pink">今日工作台</Pill>
            <Sparkles size={32} color={theme.color.blushDeep} />
          </View>
          <Text style={[styles.heroTitle, webTextWrap]}>晚上好，今天也慢慢整理{"\n"}自己的小宇宙。</Text>
          <Text style={styles.heroDate}>{friendlyDate()}</Text>
          <View style={styles.heroStats}>
            <View style={styles.heroMini}>
              <Shirt size={18} color={theme.color.roseText} />
              <Text style={styles.heroMiniTitle}>
                {weatherReady ? `${state.weather.city} · ${state.weather.weather}` : "天气未配置"}
              </Text>
              <Text style={styles.heroMiniText}>
                {weatherReady ? `${state.weather.temperature}°C / UV ${state.weather.uvIndex}` : "天气服务暂未配置"}
              </Text>
            </View>
            <View style={styles.heroMini}>
              <CalendarDays size={18} color={theme.color.roseText} />
              <Text style={styles.heroMiniTitle}>今日提醒</Text>
              <Text style={styles.heroMiniText}>{reminders.length} 条待处理</Text>
            </View>
          </View>
        </Card>

        <Card tone="pink" style={styles.weatherCard} onPress={() => goTo("life", "穿搭")} accessibilityLabel="查看今日穿搭记录">
          <SectionTitle title="今日穿搭" subtitle={weatherReady ? "来自真实天气数据" : "天气服务暂未配置"} />
          <Text style={styles.weatherText}>
            {weatherReady ? state.weather.outfitSuggestion : "接入真实天气接口后，这里会生成穿搭建议。"}
          </Text>
          {weatherReady ? (
            <View style={styles.weatherMeta}>
              <Pill tone="yellow">体感 {state.weather.feelsLike}°C</Pill>
              <Pill tone="sky">降雨 {state.weather.rainChance}%</Pill>
              <Pill tone="mint">风力 {state.weather.windLevel}</Pill>
            </View>
          ) : null}
        </Card>
      </View>

      <View style={styles.statGrid}>
        <StatCard label="今日待办" value={`${todos.today.length}`} hint={`${todos.overdue.length} 条逾期`} tone="pink" onPress={() => goTo("work", "待办")} />
        <StatCard label="今日摄入" value={`${calories} kcal`} hint={calories ? "来自今日饮食记录" : "今日暂无餐食"} tone="yellow" onPress={() => goTo("life", "饮食")} />
        <StatCard
          label="体重进度"
          value={
            weight.hasGoal && weight.hasRecords && weight.percent !== null
              ? `${weight.percent}%`
              : weight.hasRecords
                ? "暂无目标"
                : "--"
          }
          hint={
            weight.hasGoal && weight.hasRecords && weight.remaining !== null
              ? `距离目标 ${weight.remaining.toFixed(1)} ${state.weightGoal.unit}`
              : hasWeightGoal(state.weightGoal)
                ? "先记录体重"
                : "尚未设置目标"
          }
          tone="mint"
          onPress={() => goTo("life", "减肥")}
        />
        <StatCard
          label="本月预计工时收入"
          value={state.settings.defaultHourlyRate > 0 ? money(shiftSummary.income) : "--"}
          hint={
            state.settings.defaultHourlyRate > 0
              ? `${shiftSummary.hours.toFixed(1)} 小时`
              : "请先设置默认时薪"
          }
          tone="sky"
          onPress={() => goTo("work", "工时收入")}
        />
      </View>

      <View style={styles.twoCol}>
        <Card style={styles.panel} onPress={() => goTo("life", "减肥")} accessibilityLabel="查看生活记录摘要">
          <SectionTitle title="生活记录摘要" subtitle="体重、饮食、健身与私密提醒" />
          <View style={styles.rowItem}>
            <Dumbbell size={18} color={theme.color.roseText} />
            <Text style={styles.rowText}>{trainingToday ? `${trainingToday.bodyPart} · ${trainingToday.completed ? "已完成" : "待打卡"}` : "今日还没有训练安排"}</Text>
          </View>
          <View style={styles.rowItem}>
            <Utensils size={18} color={theme.color.roseText} />
            <Text style={styles.rowText}>已记录 {state.mealRecords.filter((item) => item.mealDate === today).length} 餐，热量 {calories} kcal</Text>
          </View>
          <MiniBarChart
            values={state.weightRecords.slice(-6).map((item) => item.weight)}
            labels={state.weightRecords.slice(-6).map((item) => item.recordDate.slice(5))}
          />
          {!state.weightRecords.length ? (
            <Text style={styles.emptyText}>还没有体重记录，新增后会在这里显示趋势。</Text>
          ) : null}
        </Card>

        <Card style={styles.panel} tone="mint" onPress={() => goTo("settings", "提醒")} accessibilityLabel="查看提醒设置">
          <SectionTitle title="提醒中心" subtitle="统一提醒系统生成" />
          <View style={styles.reminderList}>
            {reminders.length ? (
              reminders.slice(0, 5).map((item) => (
                <View key={item.id} style={styles.reminderItem}>
                  <Pill tone={item.severity === "urgent" ? "pink" : "yellow"}>{item.type}</Pill>
                  <View style={styles.reminderTextBox}>
                    <Text style={styles.reminderTitle}>{item.title}</Text>
                    <Text style={styles.reminderDescription}>{item.description}</Text>
                  </View>
                </View>
              ))
            ) : (
              <Text style={styles.emptyText}>暂无待处理提醒。你可以在设置里打开或关闭提醒规则。</Text>
            )}
          </View>
        </Card>
      </View>

      <View style={styles.threeCol}>
        <Card tone="yellow" style={styles.smallPanel} onPress={() => goTo("finance", "预算")} accessibilityLabel="查看预算执行">
          <SectionTitle title="预算执行" subtitle={state.budgetBuckets[0]?.name} />
          {budget ? (
            <>
              <ProgressBar value={budget.progress} tone="yellow" />
              <Text style={styles.panelText}>已用 {money(budget.used)}，剩余 {money(budget.remaining)}</Text>
            </>
          ) : null}
        </Card>

        <Card tone="pink" style={styles.smallPanel} onPress={() => goTo("finance", "存钱")} accessibilityLabel="查看存钱目标">
          <SectionTitle title="存钱目标" subtitle={currentGoal?.title ?? "暂无目标"} />
          {currentGoal && goalProgress ? (
            <>
              <ProgressBar value={goalProgress.progress} tone="pink" />
              <Text style={styles.panelText}>已存 {money(currentGoal.savedAmount)}，还差 {money(goalProgress.remaining)}</Text>
            </>
          ) : null}
        </Card>

        <Card tone="sky" style={styles.smallPanel} onPress={() => goTo("work", "排班")} accessibilityLabel="查看今日班次">
          <SectionTitle title="今日班次" subtitle={todayShift?.shiftType ?? "未排班"} />
          <Text style={styles.panelText}>
            {todayShift ? `${todayShift.startTime} - ${todayShift.endTime} · ${todayShift.note ?? ""}` : "可以在工作记录里新增班次。"}
          </Text>
        </Card>
      </View>

      <View style={styles.twoCol}>
        <Card tone="mint" style={styles.panel} onPress={() => goTo("pets", "宠物档案")} accessibilityLabel="查看宠物记录">
          <SectionTitle title="宠物待办" subtitle="洗澡、驱虫、体重与开销" />
          {state.pets.length ? (
            state.pets.map((pet) => (
              <View key={pet.id} style={styles.petLine}>
                <PawPrint size={17} color={theme.color.roseText} />
                <Text style={styles.rowText}>{pet.name} · {pet.breed} · {pet.neutered ? "已绝育" : "未绝育"}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>还没有添加宠物。</Text>
          )}
        </Card>

        <Card tone="plain" style={styles.panel} onPress={() => goTo("work", "每日资讯")} accessibilityLabel="查看每日资讯">
          <SectionTitle title="每日资讯入口" subtitle="来源白名单 + 摘要，不伪造新闻" />
          {latestNews ? (
            <View style={styles.newsLine}>
              <Newspaper size={20} color={theme.color.roseText} />
              <View style={styles.newsTextBox}>
                <Text style={styles.newsTitle}>{latestNews.title}</Text>
                <Text style={styles.newsSummary}>{latestNews.summary}</Text>
                <Text style={styles.newsSource}>{latestNews.sourceName}</Text>
              </View>
            </View>
          ) : (
            <Text style={styles.emptyText}>每日资讯服务暂未配置。</Text>
          )}
        </Card>
      </View>
    </ScreenScroll>
  );
};

const DemoDataBanner = ({
  onStart,
  onBackup,
  onDismiss
}: {
  onStart: () => void;
  onBackup: () => void;
  onDismiss: () => void;
}) => (
  <Card tone="mint" style={styles.demoBanner}>
    <SectionTitle
      title="当前展示的是演示数据"
      subtitle="你可以一键清空，然后从生活、宠物、经济、工作模块自己新增真实记录。更新版本不会覆盖你手机本地的数据。"
    />
    <Text style={styles.demoText}>
      清空后会保留基础设置、提醒规则和本地数据库结构；以后想看示例，可以在设置里恢复演示数据。
    </Text>
    <View style={styles.demoActions}>
      <SoftButton label="清空演示数据，开始填写" onPress={onStart} variant="danger" />
      <SoftButton label="先去备份/恢复" onPress={onBackup} variant="secondary" />
      <SoftButton label="知道了，不再提示" onPress={onDismiss} variant="ghost" />
    </View>
  </Card>
);

const styles = StyleSheet.create({
  heroGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.lg
  },
  demoBanner: {
    gap: theme.spacing.sm
  },
  demoText: {
    color: theme.color.cocoa,
    fontSize: theme.text.body,
    lineHeight: 22
  },
  demoActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm
  },
  heroCard: {
    flex: 1.4,
    minWidth: 260
  },
  weatherCard: {
    flex: 1,
    minWidth: 240
  },
  heroTop: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  heroTitle: {
    color: theme.color.cocoa,
    fontSize: 28,
    fontWeight: "900",
    lineHeight: 36,
    marginTop: 22,
    maxWidth: 680,
    width: "100%"
  },
  heroDate: {
    color: theme.color.roseText,
    fontSize: theme.text.body,
    fontWeight: "800",
    marginTop: 12
  },
  heroStats: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.md,
    marginTop: 24
  },
  heroMini: {
    backgroundColor: "rgba(255,255,255,0.72)",
    borderColor: theme.color.line,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    flex: 1,
    gap: 6,
    minWidth: 132,
    padding: theme.spacing.md
  },
  heroMiniTitle: {
    color: theme.color.cocoa,
    fontWeight: "900"
  },
  heroMiniText: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.small
  },
  weatherText: {
    color: theme.color.cocoa,
    fontSize: theme.text.body,
    lineHeight: 22
  },
  weatherMeta: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 16
  },
  statGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.lg
  },
  twoCol: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.lg
  },
  threeCol: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.lg
  },
  panel: {
    flex: 1,
    minWidth: 260
  },
  smallPanel: {
    flex: 1,
    minWidth: 240
  },
  rowItem: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    marginBottom: 10
  },
  rowText: {
    color: theme.color.cocoa,
    flex: 1,
    fontSize: theme.text.body
  },
  reminderList: {
    gap: 10
  },
  reminderItem: {
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.72)",
    borderColor: theme.color.line,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    padding: theme.spacing.md
  },
  reminderTextBox: {
    flex: 1
  },
  reminderTitle: {
    color: theme.color.cocoa,
    fontWeight: "900"
  },
  reminderDescription: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.small,
    marginTop: 3
  },
  panelText: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.body,
    lineHeight: 21,
    marginTop: 10
  },
  emptyText: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.body,
    lineHeight: 22
  },
  petLine: {
    alignItems: "center",
    borderBottomColor: theme.color.line,
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: 8,
    paddingVertical: 10
  },
  newsLine: {
    flexDirection: "row",
    gap: 12
  },
  newsTextBox: {
    flex: 1
  },
  newsTitle: {
    color: theme.color.cocoa,
    fontSize: theme.text.body,
    fontWeight: "900"
  },
  newsSummary: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.small,
    lineHeight: 19,
    marginTop: 6
  },
  newsSource: {
    color: theme.color.roseText,
    fontSize: theme.text.small,
    fontWeight: "800",
    marginTop: 8
  }
});
