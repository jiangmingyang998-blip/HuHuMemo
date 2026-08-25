import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { ExternalLink, LockKeyhole, ShieldCheck } from "lucide-react-native";
import {
  Card,
  EmptyState,
  MiniBarChart,
  ModuleFormModal,
  Pill,
  ProgressBar,
  RecordSection,
  ScreenScroll,
  SectionTitle,
  SoftButton,
  StatCard
} from "@/components/ui";
import { WeightPanel } from "@/components/weight/WeightPanel";
import { openBilibili } from "@/services/externalAdapters";
import { useWorkbenchStore } from "@/store/useWorkbenchStore";
import { theme } from "@/theme";
import {
  Anniversary,
  MealRecord,
  OutfitRecord,
  PeriodRecord,
  SexRecord,
  TrainingRecord
} from "@/types/models";
import { daysUntil, todayISO } from "@/utils/date";
import { isWeatherConfigured } from "@/utils/dataState";
import { mealCaloriesForDate } from "@/utils/stats";
import { formatWeightValue, weightProgress } from "@/utils/weight";

export const LifeScreen = () => {
  const state = useWorkbenchStore();
  const activeTab = state.activeTabs.life ?? "减肥";
  const today = todayISO();

  return (
    <ScreenScroll>
      {activeTab === "减肥" ? <WeightPanel /> : null}
      {activeTab === "饮食" ? <MealsPanel /> : null}
      {activeTab === "健身" ? <TrainingPanel /> : null}
      {activeTab === "经期" ? <PrivateHealthPanel /> : null}
      {activeTab === "纪念日" ? <AnniversaryPanel /> : null}
      {activeTab === "穿搭" ? <OutfitPanel /> : null}
      {activeTab === "减肥" ? null : (
      <Card tone="pink">
        <SectionTitle title="今日生活小结" subtitle="首页也会自动聚合这些状态" />
        <View style={styles.summaryGrid}>
          <Pill tone="yellow">
            体重{" "}
            {weightProgress(state.weightGoal, state.weightRecords).hasRecords
              ? `${formatWeightValue(weightProgress(state.weightGoal, state.weightRecords).current!)} ${state.weightGoal.unit}`
              : "暂无记录"}
          </Pill>
          <Pill tone="pink">热量 {mealCaloriesForDate(state.mealRecords, today)} kcal</Pill>
          <Pill tone="mint">训练 {state.trainingRecords.find((item) => item.trainingDate === today)?.completed ? "已完成" : "待打卡"}</Pill>
          <Pill tone="sky">
            穿搭{" "}
            {isWeatherConfigured(state.weather) ? `${state.weather.temperature}°C` : "天气未配置"}
          </Pill>
        </View>
      </Card>
      )}
    </ScreenScroll>
  );
};

const MealsPanel = () => {
  const state = useWorkbenchStore();
  const todayCalories = mealCaloriesForDate(state.mealRecords, todayISO());
  const todayMeals = state.mealRecords.filter((item) => item.mealDate === todayISO()).length;

  return (
    <>
      <View style={styles.statGrid}>
        <StatCard label="今日摄入" value={`${todayCalories} kcal`} hint={todayMeals ? `已记录 ${todayMeals} 餐` : "今日暂无餐食"} tone="yellow" />
        <StatCard label="今日餐数" value={`${todayMeals}`} hint="早餐/午餐/晚餐/加餐" tone="pink" />
        <StatCard label="记录总数" value={`${state.mealRecords.length}`} hint="全部饮食记录" tone="mint" />
      </View>
      {todayMeals ? (
        <Card>
          <SectionTitle title="今日热量" subtitle="来自真实饮食记录" />
          <ProgressBar value={100} tone="yellow" />
          <Text style={styles.outfitText}>今日已摄入 {todayCalories} kcal</Text>
        </Card>
      ) : (
        <EmptyState title="还没有饮食记录" description="记一笔后，这里会汇总今日热量。" />
      )}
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
      {!state.trainingRecords.length ? (
        <EmptyState title="还没有训练计划" description="在下方新增训练记录，或创建本周训练安排。" />
      ) : null}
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
      {!state.anniversaries.length ? (
        <EmptyState title="还没有纪念日" description="在下方添加纪念日，正数日和倒数日都会在这里计算。" />
      ) : null}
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
  const weatherReady = isWeatherConfigured(state.weather);
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [cityDraft, setCityDraft] = useState({ city: state.settings.city });

  const saveCity = () => {
    const city = cityDraft.city.trim();
    if (!city) return;
    state.updateSettings({ city });
    state.updateWeather({ city, configured: false });
    setCityModalOpen(false);
  };

  return (
    <>
      <Card tone="pink">
        {!state.settings.city ? (
          <>
            <EmptyState title="请先选择城市" description="城市会用于穿搭模块的天气与记录，不会跳转到全局设置。" />
            <SoftButton label="选择城市" onPress={() => { setCityDraft({ city: state.settings.city }); setCityModalOpen(true); }} variant="secondary" />
          </>
        ) : weatherReady ? (
          <>
            <SectionTitle
              title="今日天气与穿搭建议"
              subtitle={`${state.weather.city || state.settings.city} · ${state.weather.updatedAt}`}
              right={<SoftButton label="修改城市" onPress={() => { setCityDraft({ city: state.settings.city }); setCityModalOpen(true); }} variant="ghost" />}
            />
            <View style={styles.summaryGrid}>
              <Pill tone="yellow">{state.weather.weather}</Pill>
              <Pill tone="pink">{state.weather.temperature}°C</Pill>
              <Pill tone="sky">UV {state.weather.uvIndex}</Pill>
            </View>
            <Text style={styles.outfitText}>{state.weather.outfitSuggestion}</Text>
          </>
        ) : (
          <>
            <SectionTitle
              title="天气服务暂未配置"
              subtitle={`当前城市：${state.settings.city}`}
              right={<SoftButton label="修改城市" onPress={() => { setCityDraft({ city: state.settings.city }); setCityModalOpen(true); }} variant="ghost" />}
            />
            <Text style={styles.outfitText}>接入真实天气接口后，会根据 {state.settings.city} 生成穿搭建议。你仍可在下方记录实际穿搭。</Text>
          </>
        )}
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
      <ModuleFormModal
        visible={cityModalOpen}
        title="选择城市"
        subtitle="用于穿搭天气与记录，底层与其他模块共享城市字段"
        fields={[{ name: "city", label: "城市", placeholder: "例如：杭州" }]}
        values={cityDraft}
        onChange={(values) => setCityDraft(values as typeof cityDraft)}
        onClose={() => setCityModalOpen(false)}
        onSubmit={saveCity}
        submitLabel="保存城市"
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
