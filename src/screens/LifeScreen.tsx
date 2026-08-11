import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { ExternalLink, LockKeyhole, ShieldCheck } from "lucide-react-native";
import {
  Card,
  MiniBarChart,
  Pill,
  ProgressBar,
  RecordSection,
  ScreenScroll,
  SectionTitle,
  SegmentedControl,
  SoftButton,
  StatCard
} from "@/components/ui";
import { openBilibili } from "@/services/externalAdapters";
import { useWorkbenchStore } from "@/store/useWorkbenchStore";
import { theme } from "@/theme";
import {
  Anniversary,
  MealRecord,
  OutfitRecord,
  PeriodRecord,
  SexRecord,
  TrainingRecord,
  WeightRecord
} from "@/types/models";
import { daysUntil, todayISO } from "@/utils/date";
import { mealCaloriesForDate, weightProgress } from "@/utils/stats";

const tabs = ["减肥", "饮食", "健身", "经期", "纪念日", "穿搭"];

export const LifeScreen = () => {
  const state = useWorkbenchStore();
  const activeTab = state.activeTabs.life ?? tabs[0];
  const setActiveTab = state.setActiveTab;
  const today = todayISO();

  return (
    <ScreenScroll>
      <SegmentedControl options={tabs} value={activeTab} onChange={(value) => setActiveTab("life", value)} />
      {activeTab === "减肥" ? <WeightPanel /> : null}
      {activeTab === "饮食" ? <MealsPanel /> : null}
      {activeTab === "健身" ? <TrainingPanel /> : null}
      {activeTab === "经期" ? <PrivateHealthPanel /> : null}
      {activeTab === "纪念日" ? <AnniversaryPanel /> : null}
      {activeTab === "穿搭" ? <OutfitPanel /> : null}
      <Card tone="pink">
        <SectionTitle title="今日生活小结" subtitle="首页也会自动聚合这些状态" />
        <View style={styles.summaryGrid}>
          <Pill tone="yellow">体重 {weightProgress(state.weightGoal, state.weightRecords).current} {state.weightGoal.unit}</Pill>
          <Pill tone="pink">热量 {mealCaloriesForDate(state.mealRecords, today)} kcal</Pill>
          <Pill tone="mint">训练 {state.trainingRecords.find((item) => item.trainingDate === today)?.completed ? "已完成" : "待打卡"}</Pill>
          <Pill tone="sky">穿搭 {state.weather.temperature}°C</Pill>
        </View>
      </Card>
    </ScreenScroll>
  );
};

const WeightPanel = () => {
  const state = useWorkbenchStore();
  const progress = weightProgress(state.weightGoal, state.weightRecords);
  const sorted = [...state.weightRecords].sort((a, b) => a.recordDate.localeCompare(b.recordDate));

  return (
    <>
      <View style={styles.statGrid}>
        <StatCard label="当前体重" value={`${progress.current} ${state.weightGoal.unit}`} hint={`连续打卡 ${progress.streak} 天`} tone="pink" />
        <StatCard label="目标进度" value={`${progress.percent}%`} hint={`还差 ${progress.remaining.toFixed(1)} ${state.weightGoal.unit}`} tone="mint" />
        <StatCard label="阶段目标" value={`${state.weightGoal.startWeight} → ${state.weightGoal.targetWeight}`} hint="目标配置已独立建模" tone="yellow" />
      </View>
      <Card>
        <SectionTitle title="体重趋势" subtitle="轻量图表组件，后续可替换为成熟图表库" />
        <MiniBarChart values={sorted.map((item) => item.weight)} labels={sorted.map((item) => item.recordDate.slice(5))} />
      </Card>
      <RecordSection<WeightRecord>
        title="体重记录"
        description="每日体重打卡、备注和阶段成果"
        collectionKey="weightRecords"
        records={state.weightRecords}
        fields={[
          { name: "recordDate", label: "日期", type: "date", placeholder: "YYYY-MM-DD" },
          { name: "weight", label: "体重", type: "number" },
          { name: "note", label: "备注", type: "multiline" }
        ]}
        getInitialValues={() => ({ recordDate: todayISO(), weight: "", note: "" })}
        toFormValues={(record) => ({ recordDate: record.recordDate, weight: String(record.weight), note: record.note ?? "" })}
        buildRecord={(values) => ({
          recordDate: String(values.recordDate),
          weight: Number(values.weight),
          note: String(values.note ?? "")
        })}
        getTitle={(record) => `${record.weight} ${state.weightGoal.unit}`}
        getSubtitle={(record) => record.recordDate}
        getMeta={(record) => record.note ?? ""}
      />
    </>
  );
};

const MealsPanel = () => {
  const state = useWorkbenchStore();
  const todayCalories = mealCaloriesForDate(state.mealRecords, todayISO());
  const target = 1500;

  return (
    <>
      <View style={styles.statGrid}>
        <StatCard label="今日摄入" value={`${todayCalories} kcal`} hint={`剩余 ${Math.max(0, target - todayCalories)} kcal`} tone="yellow" />
        <StatCard label="今日餐数" value={`${state.mealRecords.filter((item) => item.mealDate === todayISO()).length}`} hint="早餐/午餐/晚餐/加餐" tone="pink" />
        <StatCard label="目标状态" value={todayCalories > target ? "超出" : "良好"} hint="可继续接常用食物模板" tone="mint" />
      </View>
      <Card>
        <SectionTitle title="热量进度" subtitle="日目标摄入 1500 kcal" />
        <ProgressBar value={(todayCalories / target) * 100} tone={todayCalories > target ? "pink" : "yellow"} />
      </Card>
      <RecordSection<MealRecord>
        title="饮食记录"
        description="记录餐别、食物、份量和热量"
        collectionKey="mealRecords"
        records={state.mealRecords}
        fields={[
          { name: "mealType", label: "餐别", type: "select", options: ["早餐", "午餐", "晚餐", "加餐"] },
          { name: "foodName", label: "食物名称" },
          { name: "quantity", label: "份量" },
          { name: "calories", label: "热量", type: "number" },
          { name: "mealDate", label: "日期", type: "date" },
          { name: "note", label: "备注", type: "multiline" }
        ]}
        getInitialValues={() => ({ mealType: "午餐", foodName: "", quantity: "", calories: "", mealDate: todayISO(), note: "" })}
        toFormValues={(record) => ({
          mealType: record.mealType,
          foodName: record.foodName,
          quantity: record.quantity,
          calories: String(record.calories),
          mealDate: record.mealDate,
          note: record.note ?? ""
        })}
        buildRecord={(values) => ({
          mealType: values.mealType,
          foodName: String(values.foodName),
          quantity: String(values.quantity),
          calories: Number(values.calories),
          mealDate: String(values.mealDate),
          note: String(values.note ?? "")
        })}
        getTitle={(record) => `${record.mealType} · ${record.foodName}`}
        getSubtitle={(record) => `${record.quantity} · ${record.calories} kcal`}
        getMeta={(record) => record.mealDate}
      />
    </>
  );
};

const TrainingPanel = () => {
  const state = useWorkbenchStore();
  const completed = state.trainingRecords.filter((item) => item.completed).length;

  return (
    <>
      <View style={styles.statGrid}>
        <StatCard label="训练记录" value={`${state.trainingRecords.length}`} hint="支持每周计划扩展" tone="mint" />
        <StatCard label="已完成" value={`${completed}`} hint="可按部位查看合集" tone="pink" />
        <StatCard label="今日部位" value={state.trainingRecords.find((item) => item.trainingDate === todayISO())?.bodyPart ?? "未安排"} hint="可绑定 B 站链接" tone="sky" />
      </View>
      <RecordSection<TrainingRecord>
        title="健身打卡"
        description="肩背、腰腹、臀腿、有氧 HIIT 与视频跳转"
        collectionKey="trainingRecords"
        records={state.trainingRecords}
        fields={[
          { name: "trainingDate", label: "日期", type: "date" },
          { name: "bodyPart", label: "训练部位", type: "select", options: ["肩背", "腰腹", "臀腿", "有氧HIIT"] },
          { name: "duration", label: "时长/分钟", type: "number" },
          { name: "completed", label: "已完成", type: "boolean" },
          { name: "bilibiliUrl", label: "B 站链接" },
          { name: "note", label: "备注", type: "multiline" }
        ]}
        getInitialValues={() => ({ trainingDate: todayISO(), bodyPart: "腰腹", duration: "", completed: false, bilibiliUrl: "", note: "" })}
        toFormValues={(record) => ({
          trainingDate: record.trainingDate,
          bodyPart: record.bodyPart,
          duration: String(record.duration),
          completed: record.completed,
          bilibiliUrl: record.bilibiliUrl ?? "",
          note: record.note ?? ""
        })}
        buildRecord={(values) => ({
          trainingDate: String(values.trainingDate),
          bodyPart: values.bodyPart,
          duration: Number(values.duration),
          completed: Boolean(values.completed),
          bilibiliUrl: String(values.bilibiliUrl ?? ""),
          note: String(values.note ?? "")
        })}
        getTitle={(record) => `${record.bodyPart} · ${record.duration} 分钟`}
        getSubtitle={(record) => record.trainingDate}
        getMeta={(record) => record.completed ? "已完成" : "待打卡"}
        renderExtra={(record) => (
          <SoftButton
            label="打开 B 站"
            icon={<ExternalLink size={15} color={theme.color.cocoa} />}
            onPress={() => openBilibili(record.bilibiliUrl)}
            variant="secondary"
            disabled={!record.bilibiliUrl}
          />
        )}
      />
    </>
  );
};

const PrivateHealthPanel = () => {
  const state = useWorkbenchStore();

  if (!state.privacyUnlocked) {
    return (
      <Card tone="private">
        <SectionTitle title="高隐私模块" subtitle="经期与 sex 记录默认不展示敏感详情" />
        <View style={styles.lockBox}>
          <LockKeyhole size={42} color={theme.color.roseText} />
          <Text style={styles.lockTitle}>已开启本地隐私边界</Text>
          <Text style={styles.lockText}>当前原型先用 App 内解锁状态保护列表，后续可接生物识别、本地加密和 SQLite 私密表。</Text>
          <SoftButton label="临时解锁查看" icon={<ShieldCheck size={16} color={theme.color.cocoa} />} onPress={state.togglePrivacy} />
        </View>
      </Card>
    );
  }

  return (
    <>
      <Card tone="private">
        <SectionTitle
          title="私密区已解锁"
          subtitle="离开前可重新锁定"
          right={<SoftButton label="锁定" onPress={state.togglePrivacy} variant="secondary" />}
        />
      </Card>
      <RecordSection<PeriodRecord>
        title="经期记录"
        description="周期长度、症状、情绪与提醒预测"
        collectionKey="periodRecords"
        records={state.periodRecords}
        fields={[
          { name: "startDate", label: "开始日期", type: "date" },
          { name: "endDate", label: "结束日期", type: "date" },
          { name: "cycleLength", label: "周期天数", type: "number" },
          { name: "symptoms", label: "症状" },
          { name: "mood", label: "情绪" },
          { name: "note", label: "备注", type: "multiline" }
        ]}
        getInitialValues={() => ({ startDate: todayISO(), endDate: "", cycleLength: "28", symptoms: "", mood: "", note: "" })}
        toFormValues={(record) => ({
          startDate: record.startDate,
          endDate: record.endDate ?? "",
          cycleLength: String(record.cycleLength ?? ""),
          symptoms: record.symptoms ?? "",
          mood: record.mood ?? "",
          note: record.note ?? ""
        })}
        buildRecord={(values) => ({
          startDate: String(values.startDate),
          endDate: String(values.endDate),
          cycleLength: Number(values.cycleLength),
          symptoms: String(values.symptoms ?? ""),
          mood: String(values.mood ?? ""),
          note: String(values.note ?? "")
        })}
        getTitle={(record) => `${record.startDate} 开始`}
        getSubtitle={(record) => record.endDate ? `结束 ${record.endDate}` : "进行中"}
        getMeta={(record) => record.cycleLength ? `周期 ${record.cycleLength} 天` : ""}
      />
      <RecordSection<SexRecord>
        title="sex 记录"
        description="私密备注和标签"
        collectionKey="sexRecords"
        records={state.sexRecords}
        fields={[
          { name: "recordDate", label: "日期", type: "date" },
          { name: "note", label: "备注", type: "multiline" },
          { name: "tags", label: "标签（逗号分隔）" }
        ]}
        getInitialValues={() => ({ recordDate: todayISO(), note: "", tags: "" })}
        toFormValues={(record) => ({
          recordDate: record.recordDate,
          note: record.note ?? "",
          tags: record.tags?.join(",") ?? ""
        })}
        buildRecord={(values) => ({
          recordDate: String(values.recordDate),
          note: String(values.note ?? ""),
          tags: String(values.tags ?? "").split(",").map((tag) => tag.trim()).filter(Boolean)
        })}
        getTitle={(record) => record.recordDate}
        getSubtitle={(record) => record.note ?? "私密记录"}
        getMeta={(record) => record.tags?.join(" / ") ?? ""}
      />
    </>
  );
};

const AnniversaryPanel = () => {
  const state = useWorkbenchStore();
  const nearestDays = state.anniversaries.length
    ? Math.min(...state.anniversaries.map((item) => Math.max(0, daysUntil(item.date))))
    : undefined;

  return (
    <>
      <View style={styles.statGrid}>
        <StatCard label="纪念日" value={`${state.anniversaries.length}`} hint="支持正数日/倒数日" tone="pink" />
        <StatCard label="最近提醒" value={nearestDays === undefined ? "待新增" : `${nearestDays} 天`} hint="已预留农历结构" tone="yellow" />
      </View>
      <RecordSection<Anniversary>
        title="纪念日"
        description="类似 Days Matter，支持重复和提前提醒"
        collectionKey="anniversaries"
        records={state.anniversaries}
        fields={[
          { name: "title", label: "名称" },
          { name: "date", label: "日期", type: "date" },
          { name: "type", label: "类型", type: "select", options: ["正数日", "倒数日"] },
          { name: "repeatType", label: "重复", type: "select", options: ["none", "yearly", "lunar-reserved"] },
          { name: "reminderEnabled", label: "开启提醒", type: "boolean" },
          { name: "reminderDaysBefore", label: "提前天数", type: "number" },
          { name: "note", label: "备注", type: "multiline" }
        ]}
        getInitialValues={() => ({ title: "", date: todayISO(), type: "倒数日", repeatType: "none", reminderEnabled: true, reminderDaysBefore: "3", note: "" })}
        toFormValues={(record) => ({
          title: record.title,
          date: record.date,
          type: record.type,
          repeatType: record.repeatType,
          reminderEnabled: record.reminderEnabled,
          reminderDaysBefore: String(record.reminderDaysBefore),
          note: record.note ?? ""
        })}
        buildRecord={(values) => ({
          title: String(values.title),
          date: String(values.date),
          type: values.type,
          repeatType: values.repeatType,
          reminderEnabled: Boolean(values.reminderEnabled),
          reminderDaysBefore: Number(values.reminderDaysBefore),
          note: String(values.note ?? "")
        })}
        getTitle={(record) => record.title}
        getSubtitle={(record) => `${record.type} · ${record.date}`}
        getMeta={(record) => {
          const days = daysUntil(record.date);
          return days >= 0 ? `还有 ${days} 天` : `已过去 ${Math.abs(days)} 天`;
        }}
      />
    </>
  );
};

const OutfitPanel = () => {
  const state = useWorkbenchStore();

  return (
    <>
      <Card tone="pink">
        <SectionTitle title="今日天气与穿搭建议" subtitle={`${state.weather.city} · ${state.weather.updatedAt}`} />
        <View style={styles.summaryGrid}>
          <Pill tone="yellow">{state.weather.weather}</Pill>
          <Pill tone="pink">{state.weather.temperature}°C</Pill>
          <Pill tone="sky">UV {state.weather.uvIndex}</Pill>
        </View>
        <Text style={styles.outfitText}>{state.weather.outfitSuggestion}</Text>
      </Card>
      <RecordSection<OutfitRecord>
        title="穿搭记录"
        description="天气、建议与实际穿搭"
        collectionKey="outfitRecords"
        records={state.outfitRecords}
        fields={[
          { name: "date", label: "日期", type: "date" },
          { name: "city", label: "城市" },
          { name: "weather", label: "天气" },
          { name: "temperature", label: "温度", type: "number" },
          { name: "uvIndex", label: "紫外线", type: "number" },
          { name: "outfitSuggestion", label: "穿搭建议", type: "multiline" },
          { name: "actualOutfit", label: "实际穿搭", type: "multiline" },
          { name: "note", label: "备注", type: "multiline" }
        ]}
        getInitialValues={() => ({
          date: todayISO(),
          city: state.settings.city,
          weather: state.weather.weather,
          temperature: String(state.weather.temperature),
          uvIndex: String(state.weather.uvIndex),
          outfitSuggestion: state.weather.outfitSuggestion,
          actualOutfit: "",
          note: ""
        })}
        toFormValues={(record) => ({
          date: record.date,
          city: record.city,
          weather: record.weather,
          temperature: String(record.temperature),
          uvIndex: String(record.uvIndex),
          outfitSuggestion: record.outfitSuggestion,
          actualOutfit: record.actualOutfit ?? "",
          note: record.note ?? ""
        })}
        buildRecord={(values) => ({
          date: String(values.date),
          city: String(values.city),
          weather: String(values.weather),
          temperature: Number(values.temperature),
          uvIndex: Number(values.uvIndex),
          outfitSuggestion: String(values.outfitSuggestion),
          actualOutfit: String(values.actualOutfit ?? ""),
          note: String(values.note ?? "")
        })}
        getTitle={(record) => `${record.date} · ${record.city}`}
        getSubtitle={(record) => `${record.weather} ${record.temperature}°C · UV ${record.uvIndex}`}
        getMeta={(record) => record.actualOutfit ?? record.outfitSuggestion}
      />
    </>
  );
};

const styles = StyleSheet.create({
  statGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.lg
  },
  summaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  lockBox: {
    alignItems: "center",
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.xl
  },
  lockTitle: {
    color: theme.color.cocoa,
    fontSize: 20,
    fontWeight: "900"
  },
  lockText: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.body,
    lineHeight: 22,
    maxWidth: 520,
    textAlign: "center"
  },
  outfitText: {
    color: theme.color.cocoa,
    fontSize: theme.text.body,
    lineHeight: 23,
    marginTop: theme.spacing.md
  }
});
