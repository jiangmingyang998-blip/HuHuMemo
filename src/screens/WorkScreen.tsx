import React, { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import * as Linking from "expo-linking";
import { CalendarDays, CheckCircle2, Clock, Copy, Newspaper, Star } from "lucide-react-native";
import {
  Card,
  EmptyState,
  MiniBarChart,
  ModuleFormModal,
  Pill,
  RecordSection,
  ScreenScroll,
  SectionTitle,
  SegmentedControl,
  SoftButton,
  StatCard
} from "@/components/ui";
import { addTodoToDeviceCalendar } from "@/services/calendar";
import { useWorkbenchStore } from "@/store/useWorkbenchStore";
import { theme } from "@/theme";
import { NewsBrief, Shift, Todo } from "@/types/models";
import { addDays, monthDates, todayISO, weekdayDates } from "@/utils/date";
import { calculateShiftHours, calculateShiftIncome, money, monthlyShiftSummary, todoBuckets } from "@/utils/stats";

export const WorkScreen = () => {
  const state = useWorkbenchStore();
  const activeTab = state.activeTabs.work ?? "排班";
  const summary = monthlyShiftSummary(state.shifts, state.settings.defaultHourlyRate);
  const todos = todoBuckets(state.todos);

  return (
    <ScreenScroll>
      <View style={styles.statGrid}>
        <StatCard label="本月工时" value={`${summary.hours.toFixed(1)}h`} hint="支持跨天夜班" tone="sky" />
        <StatCard label="预计收入" value={money(summary.income)} hint="工时 + 加班 + 补贴 - 扣款" tone="yellow" />
        <StatCard label="今日待办" value={`${todos.today.length}`} hint={`${todos.done.length} 条已完成`} tone="pink" />
      </View>
      {activeTab === "排班" ? <SchedulePanel /> : null}
      {activeTab === "工时收入" ? <IncomePanel /> : null}
      {activeTab === "待办" ? <TodoPanel /> : null}
      {activeTab === "每日资讯" ? <NewsPanel /> : null}
    </ScreenScroll>
  );
};

const SchedulePanel = () => {
  const state = useWorkbenchStore();
  const [mode, setMode] = useState<"周视图" | "月视图">("周视图");
  const shiftByDate = (date: string) => state.shifts.find((shift) => shift.date === date);

  const copyPreviousWeek = () => {
    const currentWeek = weekdayDates();
    const previousWeek = weekdayDates(addDays(currentWeek[0], -7));
    previousWeek.forEach((date, index) => {
      const source = shiftByDate(date);
      if (!source) return;
      const { id, createdAt, updatedAt, ...payload } = source;
      state.addRecord("shifts", { ...payload, date: currentWeek[index], note: `${source.note ?? ""} · 复制自上周` });
    });
  };

  return (
    <>
      {!state.shifts.length ? (
        <EmptyState title="本周暂无排班" description="在下方添加班次，排班数据只在工作模块内管理。" />
      ) : null}
      <Card tone="sky">
        <SectionTitle
          title="排班视图"
          subtitle="周视图和月视图都已接入同一份 Shift 数据"
          right={<SoftButton label="复制上周" icon={<Copy size={15} color={theme.color.cocoa} />} onPress={copyPreviousWeek} variant="secondary" />}
        />
        <SegmentedControl options={["周视图", "月视图"]} value={mode} onChange={(value) => setMode(value as "周视图" | "月视图")} />
        {mode === "周视图" ? (
          <View style={styles.weekGrid}>
            {weekdayDates().map((date) => {
              const shift = shiftByDate(date);
              return (
                <View key={date} style={styles.dayCard}>
                  <Text style={styles.dayTitle}>{date.slice(5)}</Text>
                  <Text style={styles.dayType}>{shift?.shiftType ?? "未排班"}</Text>
                  <Text style={styles.dayMeta}>{shift ? `${shift.startTime}-${shift.endTime}` : "可新增"}</Text>
                </View>
              );
            })}
          </View>
        ) : (
          <View style={styles.monthGrid}>
            {monthDates().map((date) => {
              const shift = shiftByDate(date);
              return (
                <View key={date} style={[styles.monthCell, shift && styles.monthCellActive]}>
                  <Text style={styles.monthDay}>{date.slice(-2)}</Text>
                  <Text style={styles.monthType} numberOfLines={1}>{shift?.shiftType ?? ""}</Text>
                </View>
              );
            })}
          </View>
        )}
      </Card>
      <ShiftRecordSection />
    </>
  );
};

const ShiftRecordSection = () => {
  const state = useWorkbenchStore();

  return (
    <RecordSection<Shift>
      title="班次记录"
      description="新增、编辑、删除班次，并自动进入工时统计"
      collectionKey="shifts"
      records={state.shifts}
      fields={[
        { name: "date", label: "日期", type: "date" },
        { name: "startTime", label: "上班时间" },
        { name: "endTime", label: "下班时间" },
        { name: "breakMinutes", label: "休息分钟", type: "number" },
        { name: "shiftType", label: "班次类型", type: "select", options: ["白班", "夜班", "休息", "请假", "加班"] },
        { name: "hourlyRate", label: "时薪", type: "number" },
        { name: "overtimeMinutes", label: "加班分钟", type: "number" },
        { name: "allowance", label: "补贴", type: "number" },
        { name: "deduction", label: "扣款", type: "number" },
        { name: "note", label: "备注", type: "multiline" }
      ]}
      getInitialValues={() => ({ date: todayISO(), startTime: "09:00", endTime: "18:00", breakMinutes: "60", shiftType: "白班", hourlyRate: String(state.settings.defaultHourlyRate), overtimeMinutes: "0", allowance: "0", deduction: "0", note: "" })}
      toFormValues={(record) => ({
        date: record.date,
        startTime: record.startTime,
        endTime: record.endTime,
        breakMinutes: String(record.breakMinutes),
        shiftType: record.shiftType,
        hourlyRate: String(record.hourlyRate ?? state.settings.defaultHourlyRate),
        overtimeMinutes: String(record.overtimeMinutes),
        allowance: String(record.allowance),
        deduction: String(record.deduction),
        note: record.note ?? ""
      })}
      buildRecord={(values) => ({
        date: String(values.date),
        startTime: String(values.startTime),
        endTime: String(values.endTime),
        breakMinutes: Number(values.breakMinutes),
        shiftType: values.shiftType,
        hourlyRate: Number(values.hourlyRate),
        overtimeMinutes: Number(values.overtimeMinutes),
        allowance: Number(values.allowance),
        deduction: Number(values.deduction),
        note: String(values.note ?? "")
      })}
      getTitle={(record) => `${record.date} · ${record.shiftType}`}
      getSubtitle={(record) => `${record.startTime}-${record.endTime} · 休息 ${record.breakMinutes} 分钟`}
      getMeta={(record) => `${calculateShiftHours(record).toFixed(1)}h · ${money(calculateShiftIncome(record, state.settings.defaultHourlyRate))}`}
    />
  );
};

const IncomePanel = () => {
  const state = useWorkbenchStore();
  const summary = monthlyShiftSummary(state.shifts, state.settings.defaultHourlyRate);
  const [rateModalOpen, setRateModalOpen] = useState(false);
  const [rateDraft, setRateDraft] = useState({
    hourlyRate: state.settings.defaultHourlyRate ? String(state.settings.defaultHourlyRate) : ""
  });

  const openRateModal = () => {
    setRateDraft({ hourlyRate: state.settings.defaultHourlyRate ? String(state.settings.defaultHourlyRate) : "" });
    setRateModalOpen(true);
  };

  const saveRate = () => {
    const hourlyRate = Number(rateDraft.hourlyRate);
    if (!hourlyRate) return;
    state.updateSettings({ defaultHourlyRate: hourlyRate });
    setRateModalOpen(false);
  };

  return (
    <>
      {state.settings.defaultHourlyRate <= 0 ? (
        <Card tone="pink">
          <EmptyState title="尚未设置时薪" description="默认时薪在收入模块内配置，保存后立即重新计算收入。" />
          <SoftButton label="设置时薪" onPress={openRateModal} variant="secondary" />
        </Card>
      ) : null}
      <View style={styles.statGrid}>
        <StatCard label="有效工时" value={`${summary.hours.toFixed(1)}h`} hint="下班 - 上班 - 休息" tone="sky" />
        <StatCard
          label="预计收入"
          value={state.settings.defaultHourlyRate > 0 ? money(summary.income) : "--"}
          hint={state.settings.defaultHourlyRate > 0 ? "来自真实班次" : "请先设置时薪"}
          tone="yellow"
        />
        <StatCard
          label="默认时薪"
          value={state.settings.defaultHourlyRate > 0 ? money(state.settings.defaultHourlyRate) : "未设置"}
          hint="点击修改"
          tone="pink"
          onPress={openRateModal}
        />
      </View>
      <Card>
        <SectionTitle title="每日收入明细" subtitle="跨天夜班自动顺延计算" />
        <MiniBarChart
          values={state.shifts.map((shift) => calculateShiftIncome(shift, state.settings.defaultHourlyRate))}
          labels={state.shifts.map((shift) => shift.date.slice(5))}
        />
      </Card>
      <Card tone="sky">
        <SectionTitle title="收入公式" subtitle="预计收入 = 普通工时收入 + 加班收入 + 补贴 - 扣款" />
        {state.shifts.slice(0, 6).map((shift) => (
          <View key={shift.id} style={styles.incomeLine}>
            <Clock size={16} color={theme.color.roseText} />
            <Text style={styles.incomeText}>{shift.date} · {shift.shiftType} · {calculateShiftHours(shift).toFixed(1)}h · {money(calculateShiftIncome(shift, state.settings.defaultHourlyRate))}</Text>
          </View>
        ))}
      </Card>
      <ModuleFormModal
        visible={rateModalOpen}
        title="设置默认时薪"
        subtitle="时薪只在收入模块内管理，用于计算班次收入"
        fields={[{ name: "hourlyRate", label: "默认时薪（元/小时）", type: "number" }]}
        values={rateDraft}
        onChange={(values) => setRateDraft(values as typeof rateDraft)}
        onClose={() => setRateModalOpen(false)}
        onSubmit={saveRate}
        submitLabel="保存时薪"
      />
    </>
  );
};

const TodoPanel = () => {
  const state = useWorkbenchStore();
  const [calendarStatus, setCalendarStatus] = useState("");

  const addCalendarReminder = async (todo: Todo) => {
    const result = await addTodoToDeviceCalendar(todo);
    setCalendarStatus(result.message);
  };

  return (
    <>
      <Card tone="pink">
        <SectionTitle title="今日待办" subtitle="点左侧可切换完成；点加到日历会生成 iPhone 系统日历提醒" />
        <View style={styles.todoList}>
          {state.todos.map((todo) => (
            <View key={todo.id} style={styles.todoItem}>
              <Pressable accessibilityRole="button" onPress={() => state.toggleTodo(todo.id)} style={styles.todoToggleArea}>
                <CheckCircle2 size={20} color={todo.completed ? theme.color.success : theme.color.cocoaSoft} />
                <View style={styles.todoTextBox}>
                  <Text style={[styles.todoTitle, todo.completed && styles.todoDone]}>{todo.title}</Text>
                  <Text style={styles.todoMeta}>{todo.date} {todo.dueTime ?? ""} · {todo.priority} · {todo.category}</Text>
                </View>
              </Pressable>
              <View style={styles.todoActions}>
                <Pill tone={todo.completed ? "mint" : "yellow"}>{todo.completed ? "完成" : "待办"}</Pill>
                <SoftButton
                  label="加到日历"
                  icon={<CalendarDays size={15} color={theme.color.cocoa} />}
                  onPress={() => addCalendarReminder(todo)}
                  variant="secondary"
                />
              </View>
            </View>
          ))}
        </View>
        {calendarStatus ? <Text style={styles.calendarStatus}>{calendarStatus}</Text> : null}
      </Card>
      <RecordSection<Todo>
        title="待办事项"
        description="今日、即将到期、已完成、全部事项的数据结构完整"
        collectionKey="todos"
        records={state.todos}
        fields={[
          { name: "title", label: "标题" },
          { name: "description", label: "描述", type: "multiline" },
          { name: "date", label: "日期", type: "date" },
          { name: "dueTime", label: "截止时间" },
          { name: "priority", label: "优先级", type: "select", options: ["低", "中", "高"] },
          { name: "category", label: "分类" },
          { name: "completed", label: "已完成", type: "boolean" },
          { name: "repeatRule", label: "周期规则" },
          { name: "note", label: "备注", type: "multiline" }
        ]}
        getInitialValues={() => ({ title: "", description: "", date: todayISO(), dueTime: "20:00", priority: "中", category: "工作", completed: false, repeatRule: "", note: "" })}
        toFormValues={(record) => ({
          title: record.title,
          description: record.description ?? "",
          date: record.date,
          dueTime: record.dueTime ?? "",
          priority: record.priority,
          category: record.category,
          completed: record.completed,
          repeatRule: record.repeatRule ?? "",
          note: record.note ?? ""
        })}
        buildRecord={(values) => ({
          title: String(values.title),
          description: String(values.description ?? ""),
          date: String(values.date),
          dueTime: String(values.dueTime ?? ""),
          priority: values.priority,
          category: String(values.category),
          completed: Boolean(values.completed),
          completedAt: values.completed ? new Date().toISOString() : undefined,
          repeatRule: String(values.repeatRule ?? ""),
          note: String(values.note ?? "")
        })}
        getTitle={(record) => record.title}
        getSubtitle={(record) => `${record.date} ${record.dueTime ?? ""} · ${record.category}`}
        getMeta={(record) => record.completed ? "已完成" : `优先级 ${record.priority}`}
      />
    </>
  );
};

const NewsPanel = () => {
  const state = useWorkbenchStore();
  const [pushTime, setPushTime] = useState(state.settings.defaultNewsPushTime);

  return (
    <>
      <Card tone="yellow">
        <SectionTitle title="每日权威资讯" subtitle="正式数据源接入前不会展示演示资讯" />
        <View style={styles.newsPrefs}>
          <Text style={styles.newsPrefLabel}>推送时间</Text>
          <TextInput
            value={pushTime}
            onChangeText={setPushTime}
            placeholder="08:00"
            placeholderTextColor={theme.color.cocoaSoft}
            style={styles.newsPrefInput}
          />
          <SoftButton
            label="保存偏好"
            variant="secondary"
            onPress={() => state.updateSettings({ defaultNewsPushTime: pushTime })}
          />
        </View>
        {state.newsBriefs.length ? (
          <View style={styles.newsStats}>
            <Pill tone="yellow">今日 {state.newsBriefs.length} 条</Pill>
            <Pill tone="mint">收藏 {state.newsBriefs.filter((item) => item.isSaved).length} 条</Pill>
            <Pill tone="pink">未读 {state.newsBriefs.filter((item) => !item.isRead).length} 条</Pill>
          </View>
        ) : (
          <Text style={styles.newsEmpty}>每日资讯服务暂未配置。</Text>
        )}
      </Card>
      <RecordSection<NewsBrief>
        title="资讯简报"
        description="AI 只做摘要整理，不伪造新闻；抓取失败时展示空状态"
        collectionKey="newsBriefs"
        records={state.newsBriefs}
        fields={[
          { name: "publishDate", label: "发布日期", type: "date" },
          { name: "title", label: "标题" },
          { name: "summary", label: "摘要", type: "multiline" },
          { name: "category", label: "分类", type: "select", options: ["经济", "政治", "社会", "国际"] },
          { name: "sourceName", label: "来源" },
          { name: "sourceUrl", label: "原文链接" },
          { name: "publishedAt", label: "发布时间" },
          { name: "importanceLevel", label: "重要度", type: "number" }
        ]}
        getInitialValues={() => ({ publishDate: todayISO(), title: "", summary: "", category: "经济", sourceName: "", sourceUrl: "", publishedAt: "", importanceLevel: "3" })}
        toFormValues={(record) => ({
          publishDate: record.publishDate,
          title: record.title,
          summary: record.summary,
          category: record.category,
          sourceName: record.sourceName,
          sourceUrl: record.sourceUrl,
          publishedAt: record.publishedAt,
          importanceLevel: String(record.importanceLevel)
        })}
        buildRecord={(values) => ({
          publishDate: String(values.publishDate),
          title: String(values.title),
          summary: String(values.summary),
          category: values.category,
          sourceName: String(values.sourceName),
          sourceUrl: String(values.sourceUrl),
          publishedAt: String(values.publishedAt),
          importanceLevel: Number(values.importanceLevel),
          isRead: false,
          isSaved: false
        })}
        getTitle={(record) => record.title}
        getSubtitle={(record) => `${record.category} · ${record.sourceName} · ${record.publishedAt}`}
        getMeta={(record) => record.summary}
        renderExtra={(record) => (
          <View style={styles.newsActions}>
            <SoftButton label={record.isRead ? "标为未读" : "标为已读"} onPress={() => state.toggleNewsRead(record.id)} variant="secondary" />
            <SoftButton label={record.isSaved ? "取消收藏" : "收藏"} icon={<Star size={15} color={theme.color.cocoa} />} onPress={() => state.toggleNewsSaved(record.id)} variant="secondary" />
            <SoftButton label="打开来源" icon={<Newspaper size={15} color={theme.color.cocoa} />} onPress={() => Linking.openURL(record.sourceUrl)} variant="ghost" />
          </View>
        )}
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
  weekGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md
  },
  dayCard: {
    backgroundColor: "rgba(255,255,255,0.76)",
    borderColor: theme.color.line,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    flex: 1,
    minWidth: 120,
    padding: theme.spacing.md
  },
  dayTitle: {
    color: theme.color.roseText,
    fontSize: theme.text.small,
    fontWeight: "900"
  },
  dayType: {
    color: theme.color.cocoa,
    fontSize: theme.text.title,
    fontWeight: "900",
    marginTop: 8
  },
  dayMeta: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.small,
    marginTop: 6
  },
  monthGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: theme.spacing.md
  },
  monthCell: {
    backgroundColor: "rgba(255,255,255,0.65)",
    borderColor: theme.color.line,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    minHeight: 54,
    padding: 7,
    width: 72
  },
  monthCellActive: {
    backgroundColor: theme.color.blush
  },
  monthDay: {
    color: theme.color.cocoa,
    fontSize: theme.text.small,
    fontWeight: "900"
  },
  monthType: {
    color: theme.color.roseText,
    fontSize: theme.text.tiny,
    marginTop: 4
  },
  incomeLine: {
    alignItems: "center",
    borderBottomColor: theme.color.line,
    borderBottomWidth: 1,
    flexDirection: "row",
    gap: 8,
    paddingVertical: 10
  },
  incomeText: {
    color: theme.color.cocoa,
    flex: 1,
    fontSize: theme.text.body
  },
  todoList: {
    gap: theme.spacing.sm
  },
  todoItem: {
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.78)",
    borderColor: theme.color.line,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm,
    padding: theme.spacing.md
  },
  todoToggleArea: {
    alignItems: "center",
    flexDirection: "row",
    flexGrow: 1,
    flexShrink: 1,
    gap: theme.spacing.sm,
    minHeight: 44,
    minWidth: 210
  },
  todoTextBox: {
    flex: 1
  },
  todoTitle: {
    color: theme.color.cocoa,
    fontSize: theme.text.body,
    fontWeight: "900"
  },
  todoDone: {
    color: theme.color.cocoaSoft,
    textDecorationLine: "line-through"
  },
  todoMeta: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.small,
    marginTop: 4
  },
  todoActions: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm
  },
  calendarStatus: {
    color: theme.color.roseText,
    fontSize: theme.text.small,
    fontWeight: "800",
    lineHeight: 20,
    marginTop: theme.spacing.md
  },
  newsStats: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  newsEmpty: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.body,
    lineHeight: 22
  },
  newsPrefs: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: theme.spacing.sm
  },
  newsPrefLabel: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.small,
    fontWeight: "800"
  },
  newsPrefInput: {
    backgroundColor: theme.color.white,
    borderColor: theme.color.line,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    color: theme.color.cocoa,
    fontSize: 16,
    minWidth: 88,
    paddingHorizontal: 10,
    paddingVertical: 8
  },
  newsActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm
  }
});
