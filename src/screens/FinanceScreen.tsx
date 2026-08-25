import React, { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { Bot, Check, CircleDollarSign, PiggyBank, Sparkles } from "lucide-react-native";
import {
  Card,
  EmptyState,
  MiniBarChart,
  Pill,
  ProgressBar,
  RecordSection,
  ScreenScroll,
  SectionTitle,
  SoftButton,
  StatCard
} from "@/components/ui";
import { useWorkbenchStore } from "@/store/useWorkbenchStore";
import { theme } from "@/theme";
import { Account, BudgetBucket, LedgerTransaction, SavingGoal, SavingGoalTransaction } from "@/types/models";
import { monthKey, todayISO } from "@/utils/date";
import { bucketUsage, money, percent, savingGoalProgress } from "@/utils/stats";

export const FinanceScreen = () => {
  const state = useWorkbenchStore();
  const activeTab = state.activeTabs.finance ?? "账本";
  const income = state.transactions.filter((item) => item.type === "income").reduce((sum, item) => sum + item.amount, 0);
  const expense = state.transactions.filter((item) => item.type === "expense").reduce((sum, item) => sum + item.amount, 0);

  return (
    <ScreenScroll>
      <View style={styles.statGrid}>
        <StatCard label="确认收入" value={money(income)} hint="收入 / 支出 / 转账分离" tone="mint" />
        <StatCard label="确认支出" value={money(expense)} hint="账单可关联预算桶" tone="pink" />
        <StatCard label="预算月份" value={monthKey()} hint="支持历史月份扩展" tone="yellow" />
      </View>
      {activeTab === "账本" ? <LedgerPanel /> : null}
      {activeTab === "账户" ? <AccountsPanel /> : null}
      {activeTab === "预算" ? <BudgetPanel /> : null}
      {activeTab === "存钱" ? <SavingPanel /> : null}
      {activeTab === "AI记账" ? <AILedgerPanel /> : null}
    </ScreenScroll>
  );
};

const AccountsPanel = () => {
  const state = useWorkbenchStore();
  const totalBalance = state.accounts.reduce((sum, item) => sum + item.balance, 0);

  return (
    <>
      <View style={styles.accountGrid}>
        {state.accounts.map((account) => (
          <Card key={account.id} tone="mint" style={styles.accountCard}>
            <SectionTitle title={account.name} subtitle={account.type === "digital" ? "电子钱包" : account.type === "card" ? "银行卡" : "现金"} />
            <Text style={styles.accountBalance}>{money(account.balance)}</Text>
          </Card>
        ))}
      </View>
      <Card tone="yellow">
        <SectionTitle title="账户总览" subtitle="账本新增记录时可以选择这些账户" />
        <View style={styles.accountSummary}>
          <Pill tone="mint">账户 {state.accounts.length} 个</Pill>
          <Pill tone="yellow">总余额 {money(totalBalance)}</Pill>
        </View>
      </Card>
      <RecordSection<Account>
        title="账户"
        description="维护现金、银行卡、微信/支付宝等本地账户"
        collectionKey="accounts"
        records={state.accounts}
        fields={[
          { name: "name", label: "账户名称" },
          { name: "type", label: "类型", type: "select", options: ["cash", "card", "digital"] },
          { name: "balance", label: "余额", type: "number" }
        ]}
        getInitialValues={() => ({ name: "", type: "digital", balance: "0" })}
        toFormValues={(record) => ({
          name: record.name,
          type: record.type,
          balance: String(record.balance)
        })}
        buildRecord={(values) => ({
          name: String(values.name),
          type: values.type,
          balance: Number(values.balance)
        })}
        getTitle={(record) => record.name}
        getSubtitle={(record) => record.type === "digital" ? "电子钱包" : record.type === "card" ? "银行卡" : "现金"}
        getMeta={(record) => money(record.balance)}
        emptyText="还没有账户"
      />
    </>
  );
};

const LedgerPanel = () => {
  const state = useWorkbenchStore();
  const accountOptions = state.accounts.map((account) => account.id);
  const bucketOptions = state.budgetBuckets.map((bucket) => bucket.id);
  const accountName = (id: string) => state.accounts.find((account) => account.id === id)?.name ?? id;
  const bucketName = (id?: string) => state.budgetBuckets.find((bucket) => bucket.id === id)?.name ?? "未关联预算";
  const recentAmounts = state.transactions.slice(0, 8).map((item) => item.amount);

  return (
    <>
      <Card tone="yellow">
        <SectionTitle title="收支趋势" subtitle="基础统计卡片与图表已接入" />
        <MiniBarChart values={recentAmounts.length ? recentAmounts : [0]} labels={state.transactions.slice(0, 8).map((item) => item.category)} />
      </Card>
      <RecordSection<LedgerTransaction>
        title="账本记录"
        description="手动输入收入、支出、转账，支出可扣减预算"
        collectionKey="transactions"
        records={state.transactions}
        fields={[
          { name: "type", label: "类型", type: "select", options: ["income", "expense", "transfer"] },
          { name: "amount", label: "金额", type: "number" },
          { name: "category", label: "分类" },
          { name: "accountId", label: "账户", type: "select", options: accountOptions },
          { name: "budgetBucketId", label: "预算桶", type: "select", options: ["", ...bucketOptions] },
          { name: "date", label: "日期", type: "date" },
          { name: "note", label: "备注", type: "multiline" }
        ]}
        getInitialValues={() => ({ type: "expense", amount: "", category: "餐饮", accountId: accountOptions[0] ?? "", budgetBucketId: bucketOptions[0] ?? "", date: todayISO(), note: "" })}
        toFormValues={(record) => ({
          type: record.type,
          amount: String(record.amount),
          category: record.category,
          accountId: record.accountId,
          budgetBucketId: record.budgetBucketId ?? "",
          date: record.date,
          note: record.note ?? ""
        })}
        buildRecord={(values) => ({
          type: values.type,
          amount: Number(values.amount),
          category: String(values.category),
          accountId: String(values.accountId),
          budgetBucketId: String(values.budgetBucketId || ""),
          date: String(values.date),
          note: String(values.note ?? ""),
          sourceType: "manual",
          status: "confirmed"
        })}
        getTitle={(record) => `${record.type === "expense" ? "-" : "+"}${money(record.amount)} · ${record.category}`}
        getSubtitle={(record) => `${record.date} · ${accountName(record.accountId)}`}
        getMeta={(record) => bucketName(record.budgetBucketId)}
      />
    </>
  );
};

const BudgetPanel = () => {
  const state = useWorkbenchStore();
  const [incomeDraft, setIncomeDraft] = useState(
    state.budgetPlans[0]?.monthlyIncome ? String(state.budgetPlans[0].monthlyIncome) : ""
  );
  const [ratiosDraft, setRatiosDraft] = useState(state.settings.budgetRatios.join("/"));
  const [namesDraft, setNamesDraft] = useState(state.settings.budgetBucketNames.join("/"));
  const currentPlan = state.budgetPlans.find((plan) => plan.month === monthKey()) ?? state.budgetPlans[0];
  const hasCurrentBudget = state.budgetBuckets.some((bucket) => bucket.planId === currentPlan?.id);

  const createBudget = () => {
    const monthlyIncome = Number(incomeDraft);
    if (!monthlyIncome) return;
    const nextRatios = ratiosDraft.split("/").map((item) => Number(item.trim()));
    const nextNames = namesDraft.split("/").map((item) => item.trim());
    const ratioSum = nextRatios.reduce((sum, item) => sum + item, 0);
    if (nextRatios.length === 4 && ratioSum === 100) {
      state.updateSettings({
        budgetRatios: nextRatios as [number, number, number, number],
        budgetBucketNames: nextNames as [string, string, string, string]
      });
    }
    state.recalculateCurrentBudget(monthlyIncome);
  };

  return (
    <>
      <Card tone="yellow">
        <SectionTitle title="4321 预算规划" subtitle="月收入、比例和账户名称都在预算模块内完成" />
        <View style={styles.inlineForm}>
          <TextInput
            value={incomeDraft}
            onChangeText={setIncomeDraft}
            keyboardType="numeric"
            placeholder="月收入"
            placeholderTextColor={theme.color.cocoaSoft}
            style={styles.input}
          />
          <TextInput
            value={ratiosDraft}
            onChangeText={setRatiosDraft}
            placeholder="比例 40/30/20/10"
            placeholderTextColor={theme.color.cocoaSoft}
            style={styles.input}
          />
          <TextInput
            value={namesDraft}
            onChangeText={setNamesDraft}
            placeholder="账户名称，用 / 分隔"
            placeholderTextColor={theme.color.cocoaSoft}
            style={styles.input}
          />
          <SoftButton
            label={hasCurrentBudget ? "重算本月预算" : "创建本月预算"}
            icon={<CircleDollarSign size={16} color={theme.color.cocoa} />}
            onPress={createBudget}
          />
        </View>
      </Card>

      <View style={styles.budgetGrid}>
        {state.budgetBuckets.filter((bucket) => bucket.planId === currentPlan?.id).length ? (
          state.budgetBuckets
            .filter((bucket) => bucket.planId === currentPlan?.id)
            .map((bucket) => <BudgetBucketCard key={bucket.id} bucket={bucket} />)
        ) : (
          <Card tone="mint">
            <SectionTitle title="还没有创建本月预算" subtitle="填写月收入后，系统会按 4321 比例生成预算账户" />
          </Card>
        )}
      </View>

      <RecordSection<BudgetBucket>
        title="预算账户"
        description="每个预算账户独立显示总额、已使用、剩余和进度"
        collectionKey="budgetBuckets"
        records={state.budgetBuckets}
        fields={[
          { name: "planId", label: "计划 ID" },
          { name: "name", label: "名称" },
          { name: "ratio", label: "比例", type: "number" },
          { name: "plannedAmount", label: "预算总额", type: "number" },
          { name: "usedAmount", label: "已使用", type: "number" },
          { name: "remainingAmount", label: "剩余", type: "number" }
        ]}
        getInitialValues={() => ({ planId: currentPlan?.id ?? "", name: "", ratio: "", plannedAmount: "", usedAmount: "0", remainingAmount: "" })}
        toFormValues={(record) => ({
          planId: record.planId,
          name: record.name,
          ratio: String(record.ratio),
          plannedAmount: String(record.plannedAmount),
          usedAmount: String(record.usedAmount),
          remainingAmount: String(record.remainingAmount)
        })}
        buildRecord={(values) => ({
          planId: String(values.planId),
          name: String(values.name),
          ratio: Number(values.ratio),
          plannedAmount: Number(values.plannedAmount),
          usedAmount: Number(values.usedAmount),
          remainingAmount: Number(values.remainingAmount)
        })}
        getTitle={(record) => record.name}
        getSubtitle={(record) => `${record.ratio}% · ${money(record.plannedAmount)}`}
        getMeta={(record) => `已用 ${money(record.usedAmount)}，剩余 ${money(record.remainingAmount)}`}
      />
    </>
  );
};

const BudgetBucketCard = ({ bucket }: { bucket: BudgetBucket }) => {
  const transactions = useWorkbenchStore((state) => state.transactions);
  const usage = bucketUsage(bucket, transactions);

  return (
    <Card style={styles.budgetCard} tone="yellow">
      <View style={styles.budgetHeader}>
        <PiggyBank size={20} color={theme.color.roseText} />
        <Text style={styles.budgetTitle}>{bucket.name}</Text>
      </View>
      <Text style={styles.budgetAmount}>{money(bucket.plannedAmount)}</Text>
      <ProgressBar value={usage.progress} tone={usage.progress > 90 ? "pink" : "yellow"} />
      <Text style={styles.budgetMeta}>已用 {money(usage.used)} · 剩余 {money(usage.remaining)} · {usage.progress}%</Text>
    </Card>
  );
};

const SavingPanel = () => {
  const state = useWorkbenchStore();
  const goalOptions = state.savingGoals.map((goal) => goal.id);
  const accountOptions = state.accounts.map((account) => account.id);
  const goalName = (id: string) => state.savingGoals.find((goal) => goal.id === id)?.title ?? id;

  return (
    <>
      {!state.savingGoals.length ? (
        <EmptyState title="还没有存钱目标" description="在下方创建目标，存入和取出都在存钱模块内完成。" />
      ) : (
      <View style={styles.savingGrid}>
        {state.savingGoals.map((goal) => {
          const progress = savingGoalProgress(goal);
          return (
            <Card key={goal.id} style={styles.savingCard} tone="pink">
              <SectionTitle title={goal.title} subtitle={`目标日 ${goal.targetDate}`} />
              <Text style={styles.savingAmount}>{money(goal.savedAmount)} / {money(goal.targetAmount)}</Text>
              <ProgressBar value={progress.progress} tone="pink" />
              <Text style={styles.budgetMeta}>还差 {money(progress.remaining)} · {progress.progress}%</Text>
            </Card>
          );
        })}
      </View>
      )}

      <RecordSection<SavingGoal>
        title="存钱目标"
        description="多目标、封面、完成归档和自动存钱计划预留"
        collectionKey="savingGoals"
        records={state.savingGoals}
        fields={[
          { name: "title", label: "目标名称" },
          { name: "targetAmount", label: "目标金额", type: "number" },
          { name: "savedAmount", label: "已存金额", type: "number" },
          { name: "targetDate", label: "目标日期", type: "date" },
          { name: "coverImage", label: "封面标识" },
          { name: "status", label: "状态", type: "select", options: ["active", "completed", "archived"] },
          { name: "note", label: "备注", type: "multiline" }
        ]}
        getInitialValues={() => ({ title: "", targetAmount: "", savedAmount: "0", targetDate: todayISO(), coverImage: "star-wallet", status: "active", note: "" })}
        toFormValues={(record) => ({
          title: record.title,
          targetAmount: String(record.targetAmount),
          savedAmount: String(record.savedAmount),
          targetDate: record.targetDate,
          coverImage: record.coverImage ?? "",
          status: record.status,
          note: record.note ?? ""
        })}
        buildRecord={(values) => ({
          title: String(values.title),
          targetAmount: Number(values.targetAmount),
          savedAmount: Number(values.savedAmount),
          targetDate: String(values.targetDate),
          coverImage: String(values.coverImage ?? ""),
          status: values.status,
          note: String(values.note ?? "")
        })}
        getTitle={(record) => record.title}
        getSubtitle={(record) => `${money(record.savedAmount)} / ${money(record.targetAmount)}`}
        getMeta={(record) => record.status}
      />

      <RecordSection<SavingGoalTransaction>
        title="存取记录"
        description="支持手动存入/取出，后续可从预算账户转入"
        collectionKey="savingGoalTransactions"
        records={state.savingGoalTransactions}
        fields={[
          { name: "goalId", label: "目标", type: "select", options: goalOptions },
          { name: "type", label: "类型", type: "select", options: ["deposit", "withdraw"] },
          { name: "amount", label: "金额", type: "number" },
          { name: "date", label: "日期", type: "date" },
          { name: "sourceAccountId", label: "来源账户", type: "select", options: ["", ...accountOptions] },
          { name: "note", label: "备注", type: "multiline" }
        ]}
        getInitialValues={() => ({ goalId: goalOptions[0] ?? "", type: "deposit", amount: "", date: todayISO(), sourceAccountId: accountOptions[0] ?? "", note: "" })}
        toFormValues={(record) => ({
          goalId: record.goalId,
          type: record.type,
          amount: String(record.amount),
          date: record.date,
          sourceAccountId: record.sourceAccountId ?? "",
          note: record.note ?? ""
        })}
        buildRecord={(values) => ({
          goalId: String(values.goalId),
          type: values.type,
          amount: Number(values.amount),
          date: String(values.date),
          sourceAccountId: String(values.sourceAccountId ?? ""),
          note: String(values.note ?? "")
        })}
        getTitle={(record) => `${record.type === "deposit" ? "存入" : "取出"} ${money(record.amount)}`}
        getSubtitle={(record) => `${goalName(record.goalId)} · ${record.date}`}
        getMeta={(record) => record.note ?? ""}
      />
    </>
  );
};

const AILedgerPanel = () => {
  const state = useWorkbenchStore();
  const [rawText, setRawText] = useState("");

  return (
    <>
      <Card tone="pink">
        <SectionTitle title="AI 对话记账" subtitle="AI记账暂未配置" />
        <Text style={styles.aiNotice}>正式 AI 接口接入前，不会自动生成待确认账单。你可以先在「记账」里手动新增。</Text>
        <View style={styles.aiInputWrap}>
          <Bot size={24} color={theme.color.roseText} />
          <TextInput
            value={rawText}
            onChangeText={setRawText}
            multiline
            editable={false}
            placeholder="例如：今天午饭 32 元，工资到账 15000"
            placeholderTextColor={theme.color.cocoaSoft}
            style={[styles.aiInput, styles.aiInputDisabled]}
          />
        </View>
      </Card>

      {state.aiResult ? (
        <Card tone="yellow">
          <SectionTitle
            title="待确认账单卡片"
            subtitle={`整体置信度 ${Math.round(state.aiResult.confidence * 100)}%，缺失字段：${state.aiResult.missingFields.join(", ") || "无"}`}
          />
          <View style={styles.aiCardList}>
            {state.aiResult.parsedTransactions.map((item) => (
              <View key={item.id} style={styles.aiCard}>
                <View style={styles.aiCardHeader}>
                  <Pill tone={item.type === "income" ? "mint" : "pink"}>{item.type}</Pill>
                  <Text style={styles.aiConfidence}>置信度 {Math.round(item.confidence * 100)}%</Text>
                </View>
                <View style={styles.aiFields}>
                  <AIField label="金额" value={String(item.amount)} onChange={(value) => state.updateAIParsedTransaction(item.id, { amount: Number(value) })} keyboardType="numeric" />
                  <AIField label="分类" value={item.category} onChange={(value) => state.updateAIParsedTransaction(item.id, { category: value })} />
                  <AIField label="日期" value={item.date} onChange={(value) => state.updateAIParsedTransaction(item.id, { date: value })} />
                  <AIField label="备注" value={item.note} onChange={(value) => state.updateAIParsedTransaction(item.id, { note: value })} />
                </View>
                {item.missingFields.length ? <Text style={styles.missingText}>需要补充：{item.missingFields.join("、")}</Text> : null}
                <SoftButton label="确认入账" icon={<Check size={16} color={theme.color.cocoa} />} onPress={() => state.confirmAITransaction(item.id)} disabled={!!item.missingFields.length || !item.amount} />
              </View>
            ))}
            {!state.aiResult.parsedTransactions.length ? (
              <View style={styles.aiDone}>
                <Text style={styles.aiDoneText}>这一批账单已经确认完成。</Text>
              </View>
            ) : null}
          </View>
        </Card>
      ) : null}
    </>
  );
};

const AIField = ({
  label,
  value,
  onChange,
  keyboardType = "default"
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  keyboardType?: "default" | "numeric";
}) => (
  <View style={styles.aiField}>
    <Text style={styles.inputLabel}>{label}</Text>
    <TextInput value={value} onChangeText={onChange} keyboardType={keyboardType} style={styles.input} />
  </View>
);

const styles = StyleSheet.create({
  statGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.lg
  },
  accountGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.lg
  },
  accountCard: {
    flex: 1,
    minWidth: 220
  },
  accountBalance: {
    color: theme.color.cocoa,
    fontSize: 26,
    fontWeight: "900"
  },
  accountSummary: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  input: {
    backgroundColor: theme.color.white,
    borderColor: theme.color.line,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    color: theme.color.cocoa,
    fontSize: 16,
    minHeight: 40,
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  inputLabel: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.small,
    fontWeight: "800",
    marginBottom: 5
  },
  inlineForm: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm
  },
  budgetGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.lg
  },
  budgetCard: {
    flex: 1,
    minWidth: 240
  },
  budgetHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8
  },
  budgetTitle: {
    color: theme.color.cocoa,
    fontSize: theme.text.body,
    fontWeight: "900"
  },
  budgetAmount: {
    color: theme.color.cocoa,
    fontSize: 24,
    fontWeight: "900",
    marginVertical: theme.spacing.md
  },
  budgetMeta: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.small,
    marginTop: 8
  },
  savingGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.lg
  },
  savingCard: {
    flex: 1,
    minWidth: 260
  },
  savingAmount: {
    color: theme.color.cocoa,
    fontSize: 22,
    fontWeight: "900",
    marginBottom: theme.spacing.md
  },
  aiInputWrap: {
    alignItems: "flex-start",
    backgroundColor: "rgba(255,255,255,0.72)",
    borderColor: theme.color.line,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    flexDirection: "row",
    gap: theme.spacing.md,
    padding: theme.spacing.md
  },
  aiInput: {
    color: theme.color.cocoa,
    flex: 1,
    fontSize: 16,
    minHeight: 80,
    textAlignVertical: "top"
  },
  aiInputDisabled: {
    opacity: 0.55
  },
  aiNotice: {
    color: theme.color.cocoa,
    fontSize: theme.text.body,
    lineHeight: 22,
    marginBottom: theme.spacing.md
  },
  aiActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md
  },
  aiCardList: {
    gap: theme.spacing.md
  },
  aiCard: {
    backgroundColor: "rgba(255,255,255,0.74)",
    borderColor: theme.color.line,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    gap: theme.spacing.md,
    padding: theme.spacing.md
  },
  aiCardHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  aiConfidence: {
    color: theme.color.roseText,
    fontSize: theme.text.small,
    fontWeight: "800"
  },
  aiFields: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm
  },
  aiField: {
    flexGrow: 1,
    flexBasis: 160
  },
  missingText: {
    color: theme.color.danger,
    fontSize: theme.text.small,
    fontWeight: "800"
  },
  aiDone: {
    alignItems: "center",
    padding: theme.spacing.lg
  },
  aiDoneText: {
    color: theme.color.roseText,
    fontWeight: "900"
  }
});
