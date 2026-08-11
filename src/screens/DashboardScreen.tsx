import React from "react";
import { StyleSheet, Text, TextStyle, View } from "react-native";
import { CalendarDays, Dumbbell, Newspaper, PawPrint, Shirt, Sparkles, Utensils } from "lucide-react-native";
import { Card, MiniBarChart, Pill, ProgressBar, ScreenScroll, SectionTitle, StatCard } from "@/components/ui";
import { useWorkbenchStore } from "@/store/useWorkbenchStore";
import { theme } from "@/theme";
import { ReminderInstance } from "@/types/models";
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

const webTextWrap = {
  wordBreak: "break-all"
} as unknown as TextStyle;

export const DashboardScreen = ({ reminders }: { reminders: ReminderInstance[] }) => {
  const state = useWorkbenchStore();
  const today = todayISO();
  const weight = weightProgress(state.weightGoal, state.weightRecords);
  const calories = mealCaloriesForDate(state.mealRecords, today);
  const todos = todoBuckets(state.todos);
  const currentGoal = state.savingGoals.find((goal) => goal.status === "active");
  const goalProgress = currentGoal ? savingGoalProgress(currentGoal) : undefined;
  const budget = state.budgetBuckets[0] ? bucketUsage(state.budgetBuckets[0], state.transactions) : undefined;
  const shiftSummary = monthlyShiftSummary(state.shifts, state.settings.defaultHourlyRate);
  const todayShift = state.shifts.find((shift) => shift.date === today);
  const trainingToday = state.trainingRecords.find((item) => item.trainingDate === today);
  const latestNews = state.newsBriefs[0];

  return (
    <ScreenScroll>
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
              <Text style={styles.heroMiniTitle}>{state.weather.city} · {state.weather.weather}</Text>
              <Text style={styles.heroMiniText}>{state.weather.temperature}°C / UV {state.weather.uvIndex}</Text>
            </View>
            <View style={styles.heroMini}>
              <CalendarDays size={18} color={theme.color.roseText} />
              <Text style={styles.heroMiniTitle}>今日提醒</Text>
              <Text style={styles.heroMiniText}>{reminders.length} 条待处理</Text>
            </View>
          </View>
        </Card>

        <Card tone="pink" style={styles.weatherCard}>
          <SectionTitle title="今日穿搭" subtitle="天气接口已抽象，当前使用 mock 数据" />
          <Text style={styles.weatherText}>{state.weather.outfitSuggestion}</Text>
          <View style={styles.weatherMeta}>
            <Pill tone="yellow">体感 {state.weather.feelsLike}°C</Pill>
            <Pill tone="sky">降雨 {state.weather.rainChance}%</Pill>
            <Pill tone="mint">风力 {state.weather.windLevel}</Pill>
          </View>
        </Card>
      </View>

      <View style={styles.statGrid}>
        <StatCard label="今日待办" value={`${todos.today.length}`} hint={`${todos.overdue.length} 条逾期`} tone="pink" />
        <StatCard label="今日摄入" value={`${calories} kcal`} hint="目标 1500 kcal" tone="yellow" />
        <StatCard label="体重进度" value={`${weight.percent}%`} hint={`距离目标 ${weight.remaining.toFixed(1)} ${state.weightGoal.unit}`} tone="mint" />
        <StatCard label="本月预计工时收入" value={money(shiftSummary.income)} hint={`${shiftSummary.hours.toFixed(1)} 小时`} tone="sky" />
      </View>

      <View style={styles.twoCol}>
        <Card style={styles.panel}>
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
        </Card>

        <Card style={styles.panel} tone="mint">
          <SectionTitle title="提醒中心" subtitle="统一提醒系统生成" />
          <View style={styles.reminderList}>
            {reminders.slice(0, 5).map((item) => (
              <View key={item.id} style={styles.reminderItem}>
                <Pill tone={item.severity === "urgent" ? "pink" : "yellow"}>{item.type}</Pill>
                <View style={styles.reminderTextBox}>
                  <Text style={styles.reminderTitle}>{item.title}</Text>
                  <Text style={styles.reminderDescription}>{item.description}</Text>
                </View>
              </View>
            ))}
          </View>
        </Card>
      </View>

      <View style={styles.threeCol}>
        <Card tone="yellow" style={styles.smallPanel}>
          <SectionTitle title="预算执行" subtitle={state.budgetBuckets[0]?.name} />
          {budget ? (
            <>
              <ProgressBar value={budget.progress} tone="yellow" />
              <Text style={styles.panelText}>已用 {money(budget.used)}，剩余 {money(budget.remaining)}</Text>
            </>
          ) : null}
        </Card>

        <Card tone="pink" style={styles.smallPanel}>
          <SectionTitle title="存钱目标" subtitle={currentGoal?.title ?? "暂无目标"} />
          {currentGoal && goalProgress ? (
            <>
              <ProgressBar value={goalProgress.progress} tone="pink" />
              <Text style={styles.panelText}>已存 {money(currentGoal.savedAmount)}，还差 {money(goalProgress.remaining)}</Text>
            </>
          ) : null}
        </Card>

        <Card tone="sky" style={styles.smallPanel}>
          <SectionTitle title="今日班次" subtitle={todayShift?.shiftType ?? "未排班"} />
          <Text style={styles.panelText}>
            {todayShift ? `${todayShift.startTime} - ${todayShift.endTime} · ${todayShift.note ?? ""}` : "可以在工作记录里新增班次。"}
          </Text>
        </Card>
      </View>

      <View style={styles.twoCol}>
        <Card tone="mint" style={styles.panel}>
          <SectionTitle title="宠物待办" subtitle="洗澡、驱虫、体重与开销" />
          {state.pets.map((pet) => (
            <View key={pet.id} style={styles.petLine}>
              <PawPrint size={17} color={theme.color.roseText} />
              <Text style={styles.rowText}>{pet.name} · {pet.breed} · {pet.neutered ? "已绝育" : "未绝育"}</Text>
            </View>
          ))}
        </Card>

        <Card tone="plain" style={styles.panel}>
          <SectionTitle title="每日资讯入口" subtitle="来源白名单 + 摘要，不伪造新闻" />
          <View style={styles.newsLine}>
            <Newspaper size={20} color={theme.color.roseText} />
            <View style={styles.newsTextBox}>
              <Text style={styles.newsTitle}>{latestNews?.title}</Text>
              <Text style={styles.newsSummary}>{latestNews?.summary}</Text>
              <Text style={styles.newsSource}>{latestNews?.sourceName}</Text>
            </View>
          </View>
        </Card>
      </View>
    </ScreenScroll>
  );
};

const styles = StyleSheet.create({
  heroGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.lg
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
