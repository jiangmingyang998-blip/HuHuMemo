import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Search, Sparkles } from "lucide-react-native";
import { Card, EmptyState, Pill, ScreenScroll, SectionTitle, SoftButton } from "@/components/ui";
import { useWorkbenchStore } from "@/store/useWorkbenchStore";
import { theme } from "@/theme";
import { ModuleId } from "@/types/models";
import { money } from "@/utils/stats";

type SearchTone = "pink" | "yellow" | "mint" | "sky" | "plain";

interface SearchItem {
  id: string;
  module: ModuleId;
  tab?: string;
  label: string;
  title: string;
  subtitle: string;
  tone: SearchTone;
}

const moduleLabels: Record<ModuleId, string> = {
  dashboard: "首页",
  life: "生活记录",
  pets: "养宠记录",
  finance: "经济记录",
  work: "工作记录",
  settings: "设置"
};

const includesTerm = (item: SearchItem, term: string) =>
  [item.label, item.title, item.subtitle, item.tab, moduleLabels[item.module]]
    .join(" ")
    .toLowerCase()
    .includes(term);

export const SearchResultsScreen = ({ query }: { query: string }) => {
  const state = useWorkbenchStore();
  const term = query.trim().toLowerCase();

  const results = useMemo<SearchItem[]>(() => {
    if (!term) return [];

    const petName = (id: string) => state.pets.find((pet) => pet.id === id)?.name ?? id;
    const accountName = (id: string) => state.accounts.find((account) => account.id === id)?.name ?? id;
    const goalName = (id: string) => state.savingGoals.find((goal) => goal.id === id)?.title ?? id;

    const items: SearchItem[] = [
      ...state.weightRecords.map((item) => ({
        id: item.id,
        module: "life" as ModuleId,
        tab: "减肥",
        label: "体重",
        title: `${item.weight} ${state.weightGoal.unit}`,
        subtitle: `${item.recordDate} ${item.note ?? ""}`,
        tone: "pink" as SearchTone
      })),
      ...state.mealRecords.map((item) => ({
        id: item.id,
        module: "life" as ModuleId,
        tab: "饮食",
        label: "饮食",
        title: `${item.mealType} · ${item.foodName}`,
        subtitle: `${item.mealDate} ${item.quantity} ${item.calories} kcal ${item.note ?? ""}`,
        tone: "yellow" as SearchTone
      })),
      ...state.trainingRecords.map((item) => ({
        id: item.id,
        module: "life" as ModuleId,
        tab: "健身",
        label: "健身",
        title: `${item.bodyPart} · ${item.duration} 分钟`,
        subtitle: `${item.trainingDate} ${item.completed ? "已完成" : "待打卡"} ${item.note ?? ""}`,
        tone: "mint" as SearchTone
      })),
      ...state.anniversaries.map((item) => ({
        id: item.id,
        module: "life" as ModuleId,
        tab: "纪念日",
        label: "纪念日",
        title: item.title,
        subtitle: `${item.date} ${item.note ?? ""}`,
        tone: "pink" as SearchTone
      })),
      ...state.outfitRecords.map((item) => ({
        id: item.id,
        module: "life" as ModuleId,
        tab: "穿搭",
        label: "穿搭",
        title: `${item.date} · ${item.city}`,
        subtitle: `${item.weather} ${item.actualOutfit ?? item.outfitSuggestion}`,
        tone: "sky" as SearchTone
      })),
      ...state.pets.map((item) => ({
        id: item.id,
        module: "pets" as ModuleId,
        tab: "宠物档案",
        label: "宠物",
        title: item.name,
        subtitle: `${item.type} ${item.breed} ${item.gender} ${item.note ?? ""}`,
        tone: "mint" as SearchTone
      })),
      ...state.petExpenses.map((item) => ({
        id: item.id,
        module: "pets" as ModuleId,
        tab: "开销",
        label: "养宠开销",
        title: `${petName(item.petId)} · ${money(item.amount)}`,
        subtitle: `${item.category} ${item.expenseDate} ${item.note ?? ""}`,
        tone: "yellow" as SearchTone
      })),
      ...state.petWeightRecords.map((item) => ({
        id: item.id,
        module: "pets" as ModuleId,
        tab: "体重",
        label: "宠物体重",
        title: `${petName(item.petId)} · ${item.weight} kg`,
        subtitle: `${item.recordDate} ${item.note ?? ""}`,
        tone: "mint" as SearchTone
      })),
      ...state.petBathRecords.map((item) => ({
        id: item.id,
        module: "pets" as ModuleId,
        tab: "洗澡",
        label: "洗澡",
        title: `${petName(item.petId)} · ${item.bathType}`,
        subtitle: `${item.bathDate} 下次 ${item.nextReminderDate} ${item.note ?? ""}`,
        tone: "sky" as SearchTone
      })),
      ...state.petDewormRecords.map((item) => ({
        id: item.id,
        module: "pets" as ModuleId,
        tab: "驱虫",
        label: "驱虫",
        title: `${petName(item.petId)} · ${item.dewormType}`,
        subtitle: `${item.medicineName} ${item.dosage} ${item.dewormDate} ${item.note ?? ""}`,
        tone: "pink" as SearchTone
      })),
      ...state.accounts.map((item) => ({
        id: item.id,
        module: "finance" as ModuleId,
        tab: "账户",
        label: "账户",
        title: item.name,
        subtitle: `${item.type} ${money(item.balance)}`,
        tone: "mint" as SearchTone
      })),
      ...state.transactions.map((item) => ({
        id: item.id,
        module: "finance" as ModuleId,
        tab: "账本",
        label: "账单",
        title: `${item.type === "expense" ? "支出" : item.type === "income" ? "收入" : "转账"} · ${money(item.amount)}`,
        subtitle: `${item.category} ${accountName(item.accountId)} ${item.date} ${item.note ?? ""}`,
        tone: item.type === "income" ? "mint" as SearchTone : "pink" as SearchTone
      })),
      ...state.budgetBuckets.map((item) => ({
        id: item.id,
        module: "finance" as ModuleId,
        tab: "预算",
        label: "预算",
        title: item.name,
        subtitle: `${item.ratio}% ${money(item.plannedAmount)} 已用 ${money(item.usedAmount)}`,
        tone: "yellow" as SearchTone
      })),
      ...state.savingGoals.map((item) => ({
        id: item.id,
        module: "finance" as ModuleId,
        tab: "存钱",
        label: "存钱目标",
        title: item.title,
        subtitle: `${money(item.savedAmount)} / ${money(item.targetAmount)} ${item.note ?? ""}`,
        tone: "pink" as SearchTone
      })),
      ...state.savingGoalTransactions.map((item) => ({
        id: item.id,
        module: "finance" as ModuleId,
        tab: "存钱",
        label: "存取记录",
        title: `${item.type === "deposit" ? "存入" : "取出"} ${money(item.amount)}`,
        subtitle: `${goalName(item.goalId)} ${item.date} ${item.note ?? ""}`,
        tone: "sky" as SearchTone
      })),
      ...state.shifts.map((item) => ({
        id: item.id,
        module: "work" as ModuleId,
        tab: "排班",
        label: "排班",
        title: `${item.date} · ${item.shiftType}`,
        subtitle: `${item.startTime}-${item.endTime} ${item.note ?? ""}`,
        tone: "sky" as SearchTone
      })),
      ...state.todos.map((item) => ({
        id: item.id,
        module: "work" as ModuleId,
        tab: "待办",
        label: "待办",
        title: item.title,
        subtitle: `${item.date} ${item.dueTime ?? ""} ${item.priority} ${item.category} ${item.description ?? ""}`,
        tone: item.completed ? "mint" as SearchTone : "pink" as SearchTone
      })),
      ...state.newsBriefs.map((item) => ({
        id: item.id,
        module: "work" as ModuleId,
        tab: "每日资讯",
        label: "资讯",
        title: item.title,
        subtitle: `${item.category} ${item.sourceName} ${item.summary}`,
        tone: "plain" as SearchTone
      }))
    ];

    return items.filter((item) => includesTerm(item, term)).slice(0, 50);
  }, [state, term]);

  const openResult = (item: SearchItem) => {
    if (item.tab) {
      state.setActiveTab(item.module, item.tab);
    }
    state.setSelectedModule(item.module);
    state.setSearchQuery("");
  };

  return (
    <ScreenScroll>
      <Card tone="yellow">
        <SectionTitle
          title="搜索结果"
          subtitle={`正在搜索「${query.trim()}」`}
          right={<SoftButton label="清空搜索" onPress={() => state.setSearchQuery("")} variant="secondary" />}
        />
        <View style={styles.searchMeta}>
          <Search size={18} color={theme.color.roseText} />
          <Text style={styles.searchMetaText}>找到 {results.length} 条本地记录，点任意结果可以跳转到对应页面。</Text>
        </View>
      </Card>

      {results.length ? (
        <View style={styles.resultList}>
          {results.map((item) => (
            <Pressable
              key={`${item.module}-${item.tab}-${item.id}`}
              accessibilityRole="button"
              accessibilityLabel={`打开${item.title}`}
              onPress={() => openResult(item)}
              style={({ pressed }) => [styles.resultItem, pressed && styles.pressed]}
            >
              <Pill tone={item.tone}>{item.label}</Pill>
              <View style={styles.resultText}>
                <Text style={styles.resultTitle}>{item.title}</Text>
                <Text style={styles.resultSubtitle}>{moduleLabels[item.module]}{item.tab ? ` / ${item.tab}` : ""} · {item.subtitle}</Text>
              </View>
              <Sparkles size={18} color={theme.color.blushDeep} />
            </Pressable>
          ))}
        </View>
      ) : (
        <EmptyState title="没有搜到相关记录" description="换一个关键词，或先去对应模块新增真实数据。" />
      )}
    </ScreenScroll>
  );
};

const styles = StyleSheet.create({
  searchMeta: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8
  },
  searchMetaText: {
    color: theme.color.cocoaSoft,
    flex: 1,
    fontSize: theme.text.body
  },
  resultList: {
    gap: theme.spacing.sm
  },
  resultItem: {
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.8)",
    borderColor: theme.color.line,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.md,
    minHeight: 72,
    padding: theme.spacing.md
  },
  resultText: {
    flex: 1,
    gap: 4,
    minWidth: 180
  },
  resultTitle: {
    color: theme.color.cocoa,
    fontSize: theme.text.body,
    fontWeight: "900"
  },
  resultSubtitle: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.small,
    lineHeight: 19
  },
  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.99 }]
  }
});
