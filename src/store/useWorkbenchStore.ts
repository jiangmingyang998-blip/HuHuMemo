import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { emptyWorkbenchData } from "@/data/emptyData";
import { demoWorkbenchData } from "@/data/mockData";
import { parseLedgerText, parsedToTransaction } from "@/services/aiLedger";
import { jsonStorage, storageKeys } from "@/services/storage";
import {
  AIParsedTransaction,
  AILedgerParseResult,
  AppSettings,
  CollectionKey,
  LedgerTransaction,
  ModuleId,
  SavingGoalTransaction,
  WorkbenchData,
  WeightRecord
} from "@/types/models";
import { monthKey, todayISO } from "@/utils/date";

export const workbenchDataKeys: Array<keyof WorkbenchData> = [
  "weightGoal",
  "weightRecords",
  "mealRecords",
  "trainingRecords",
  "periodRecords",
  "sexRecords",
  "anniversaries",
  "outfitRecords",
  "pets",
  "petExpenses",
  "petWeightRecords",
  "petBathRecords",
  "petDewormRecords",
  "accounts",
  "transactions",
  "budgetPlans",
  "budgetBuckets",
  "savingGoals",
  "savingGoalTransactions",
  "shifts",
  "todos",
  "newsBriefs",
  "reminderRules",
  "settings",
  "weather"
];

type TabMap = Partial<Record<ModuleId, string>>;

interface WorkbenchState extends WorkbenchData {
  selectedModule: ModuleId;
  searchQuery: string;
  activeTabs: TabMap;
  privacyUnlocked: boolean;
  aiResult?: AILedgerParseResult;
  setSelectedModule: (moduleId: ModuleId) => void;
  setSearchQuery: (query: string) => void;
  setActiveTab: (moduleId: ModuleId, tab: string) => void;
  togglePrivacy: () => void;
  updateWeightGoal: (patch: Partial<WorkbenchData["weightGoal"]>) => void;
  addWeightRecord: (payload: { weight: number; recordDate: string; note?: string }) => void;
  updateWeightRecord: (id: string, payload: { weight: number; recordDate: string; note?: string }) => void;
  deleteWeightRecord: (id: string) => void;
  saveWeightGoal: (payload: { startWeight: number; targetWeight: number; unit?: "kg" | "jin" }) => void;
  markDemoDataNoticeSeen: () => void;
  addRecord: (collection: CollectionKey, record: Record<string, unknown>) => void;
  updateRecord: (collection: CollectionKey, id: string, patch: Record<string, unknown>) => void;
  deleteRecord: (collection: CollectionKey, id: string) => void;
  toggleTodo: (id: string) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  updateWeather: (patch: Partial<WorkbenchData["weather"]>) => void;
  runAIParse: (rawText: string) => void;
  updateAIParsedTransaction: (id: string, patch: Partial<AIParsedTransaction>) => void;
  confirmAITransaction: (id: string) => void;
  clearAIResult: () => void;
  recalculateCurrentBudget: (monthlyIncome: number) => void;
  addSavingGoalTransaction: (transaction: Omit<SavingGoalTransaction, "id" | "createdAt" | "updatedAt">) => void;
  toggleReminderRule: (id: string) => void;
  toggleNewsSaved: (id: string) => void;
  toggleNewsRead: (id: string) => void;
  replaceData: (data: Partial<WorkbenchData>) => void;
  clearDemoData: () => void;
  restoreDemoData: () => void;
}

const now = () => new Date().toISOString();

const makeId = (prefix: string) => `${prefix}-${Date.now()}-${Math.round(Math.random() * 9999)}`;

const normalizeRecord = (collection: CollectionKey, record: Record<string, unknown>) => ({
  ...record,
  id: typeof record.id === "string" ? record.id : makeId(collection),
  createdAt: typeof record.createdAt === "string" ? record.createdAt : now(),
  updatedAt: now()
});

const applyBudgetDelta = (state: WorkbenchState, bucketId: string | undefined, delta: number) => {
  if (!bucketId || !delta) return state.budgetBuckets;
  return state.budgetBuckets.map((bucket) => {
    if (bucket.id !== bucketId) return bucket;
    const usedAmount = Math.max(0, bucket.usedAmount + delta);
    return {
      ...bucket,
      usedAmount,
      remainingAmount: Math.max(0, bucket.plannedAmount - usedAmount),
      updatedAt: now()
    };
  });
};

const transactionContribution = (transaction: Partial<LedgerTransaction> | undefined) => {
  if (!transaction || transaction.status !== "confirmed" || transaction.type !== "expense") {
    return { bucketId: undefined, amount: 0 };
  }
  return { bucketId: transaction.budgetBucketId, amount: Number(transaction.amount ?? 0) };
};

const savingContribution = (transaction: Partial<SavingGoalTransaction> | undefined) => {
  if (!transaction?.goalId) {
    return { goalId: undefined, amount: 0 };
  }
  const amount = Number(transaction.amount ?? 0);
  return {
    goalId: transaction.goalId,
    amount: transaction.type === "withdraw" ? -amount : amount
  };
};

const applySavingDelta = (goals: WorkbenchState["savingGoals"], goalId: string | undefined, delta: number) => {
  if (!goalId || !Number.isFinite(delta) || delta === 0) return goals;
  return goals.map((goal) =>
    goal.id === goalId
      ? { ...goal, savedAmount: Math.max(0, goal.savedAmount + delta), updatedAt: now() }
      : goal
  );
};

export const pickWorkbenchData = (state: Partial<WorkbenchData>) =>
  workbenchDataKeys.reduce((acc, key) => {
    if (state[key] !== undefined) {
      return {
        ...acc,
        [key]: state[key]
      };
    }
    return acc;
  }, {} as Partial<WorkbenchData>);

const demoRecordIdsByCollection = workbenchDataKeys.reduce((acc, key) => {
  const value = demoWorkbenchData[key];
  if (Array.isArray(value)) {
    acc[key as CollectionKey] = new Set(value.map((item) => item.id).filter(Boolean));
  }
  return acc;
}, {} as Partial<Record<CollectionKey, Set<string>>>);

const removeDemoRecords = <T extends { id: string }>(collection: CollectionKey, records: T[]) => {
  const demoIds = demoRecordIdsByCollection[collection];
  if (!demoIds?.size) return records;
  return records.filter((record) => !demoIds.has(record.id));
};

const cleanLocalData = (state: WorkbenchState): Partial<WorkbenchData> => ({
  weightGoal: state.weightGoal,
  weightRecords: removeDemoRecords("weightRecords", state.weightRecords),
  mealRecords: removeDemoRecords("mealRecords", state.mealRecords),
  trainingRecords: removeDemoRecords("trainingRecords", state.trainingRecords),
  periodRecords: removeDemoRecords("periodRecords", state.periodRecords),
  sexRecords: removeDemoRecords("sexRecords", state.sexRecords),
  anniversaries: removeDemoRecords("anniversaries", state.anniversaries),
  outfitRecords: removeDemoRecords("outfitRecords", state.outfitRecords),
  pets: removeDemoRecords("pets", state.pets),
  petExpenses: removeDemoRecords("petExpenses", state.petExpenses),
  petWeightRecords: removeDemoRecords("petWeightRecords", state.petWeightRecords),
  petBathRecords: removeDemoRecords("petBathRecords", state.petBathRecords),
  petDewormRecords: removeDemoRecords("petDewormRecords", state.petDewormRecords),
  accounts: removeDemoRecords("accounts", state.accounts),
  transactions: removeDemoRecords("transactions", state.transactions),
  budgetPlans: removeDemoRecords("budgetPlans", state.budgetPlans),
  budgetBuckets: removeDemoRecords("budgetBuckets", state.budgetBuckets),
  savingGoals: removeDemoRecords("savingGoals", state.savingGoals),
  savingGoalTransactions: removeDemoRecords("savingGoalTransactions", state.savingGoalTransactions),
  shifts: removeDemoRecords("shifts", state.shifts),
  todos: removeDemoRecords("todos", state.todos),
  newsBriefs: removeDemoRecords("newsBriefs", state.newsBriefs),
  settings: state.settings,
  reminderRules: state.reminderRules,
  weather: state.weather
});

const isDemoWeightGoal = (goal: WorkbenchData["weightGoal"]) =>
  goal.startWeight === demoWorkbenchData.weightGoal.startWeight &&
  goal.targetWeight === demoWorkbenchData.weightGoal.targetWeight;

const isDemoWeather = (weather: WorkbenchData["weather"]) =>
  weather.city === demoWorkbenchData.weather.city &&
  weather.weather === demoWorkbenchData.weather.weather &&
  weather.temperature === demoWorkbenchData.weather.temperature &&
  weather.feelsLike === demoWorkbenchData.weather.feelsLike;

const migratePersistedState = (state: Partial<WorkbenchData>): Partial<WorkbenchData> => {
  const merged = { ...emptyWorkbenchData, ...state };
  const cleaned = cleanLocalData(merged as WorkbenchState);
  const weightRecords = cleaned.weightRecords ?? [];

  let weightGoal = cleaned.weightGoal ?? emptyWorkbenchData.weightGoal;
  if (weightRecords.length === 0 && isDemoWeightGoal(weightGoal)) {
    weightGoal = emptyWorkbenchData.weightGoal;
  }

  let weather = cleaned.weather ?? emptyWorkbenchData.weather;
  if (isDemoWeather(weather)) {
    weather = emptyWorkbenchData.weather;
  }

  return {
    ...cleaned,
    weightGoal,
    weather,
    settings: {
      ...emptyWorkbenchData.settings,
      ...cleaned.settings,
      demoDataEnabled: false,
      demoDataNoticeSeen: true
    }
  };
};

export const useWorkbenchStore = create<WorkbenchState>()(
  persist(
    (set, get) => ({
      ...emptyWorkbenchData,
      selectedModule: "dashboard",
      searchQuery: "",
      activeTabs: {
        life: "减肥",
        pets: "宠物档案",
        finance: "账本",
        work: "排班",
        settings: "主题"
      },
      privacyUnlocked: false,
      aiResult: undefined,
      setSelectedModule: (moduleId) => set({ selectedModule: moduleId }),
      setSearchQuery: (searchQuery) => set({ searchQuery }),
      setActiveTab: (moduleId, tab) =>
        set((state) => ({ activeTabs: { ...state.activeTabs, [moduleId]: tab } })),
      togglePrivacy: () => set((state) => ({ privacyUnlocked: !state.privacyUnlocked })),
      updateWeightGoal: (patch) =>
        set((state) => ({
          weightGoal: {
            ...state.weightGoal,
            ...patch
          }
        })),
      addWeightRecord: (payload) =>
        set((state) => {
          const item = normalizeRecord("weightRecords", payload) as WeightRecord;
          const weightRecords = [item, ...state.weightRecords];
          let weightGoal = state.weightGoal;
          if (weightGoal.startWeight <= 0) {
            weightGoal = { ...weightGoal, startWeight: item.weight };
          }
          return { weightRecords, weightGoal };
        }),
      updateWeightRecord: (id, payload) =>
        set((state) => ({
          weightRecords: state.weightRecords.map((record) =>
            record.id === id
              ? {
                  ...record,
                  ...payload,
                  updatedAt: now()
                }
              : record
          )
        })),
      deleteWeightRecord: (id) =>
        set((state) => ({
          weightRecords: state.weightRecords.filter((record) => record.id !== id)
        })),
      saveWeightGoal: (payload) =>
        set((state) => {
          const unit = payload.unit ?? state.weightGoal.unit ?? state.settings.weightUnit ?? "kg";
          return {
            weightGoal: {
              startWeight: payload.startWeight,
              targetWeight: payload.targetWeight,
              unit
            },
            settings: {
              ...state.settings,
              weightUnit: unit
            }
          };
        }),
      markDemoDataNoticeSeen: () =>
        set((state) => ({
          settings: {
            ...state.settings,
            demoDataNoticeSeen: true
          }
        })),
      addRecord: (collection, record) =>
        set((state) => {
          const item = normalizeRecord(collection, record);
          const list = (state[collection] as unknown[]) ?? [];
          const next: Partial<WorkbenchState> = {
            [collection]: [item, ...list]
          } as Partial<WorkbenchState>;

          if (collection === "transactions") {
            const contribution = transactionContribution(item as LedgerTransaction);
            next.budgetBuckets = applyBudgetDelta(state, contribution.bucketId, contribution.amount);
          }

          if (collection === "savingGoalTransactions") {
            const transaction = item as SavingGoalTransaction;
            const contribution = savingContribution(transaction);
            next.savingGoals = applySavingDelta(state.savingGoals, contribution.goalId, contribution.amount);
          }

          return next;
        }),
      updateRecord: (collection, id, patch) =>
        set((state) => {
          const list = ((state[collection] as unknown[]) ?? []) as Array<Record<string, unknown>>;
          const previous = list.find((item) => item.id === id);
          const updatedList = list.map((item) =>
            item.id === id
              ? {
                  ...item,
                  ...patch,
                  updatedAt: now()
                }
              : item
          );
          const next: Partial<WorkbenchState> = { [collection]: updatedList } as Partial<WorkbenchState>;

          if (collection === "transactions") {
            const oldContribution = transactionContribution(previous as unknown as LedgerTransaction);
            const nextTransaction = updatedList.find((item) => item.id === id) as unknown as LedgerTransaction;
            const newContribution = transactionContribution(nextTransaction);
            let buckets = applyBudgetDelta(state, oldContribution.bucketId, -oldContribution.amount);
            buckets = applyBudgetDelta({ ...state, budgetBuckets: buckets } as WorkbenchState, newContribution.bucketId, newContribution.amount);
            next.budgetBuckets = buckets;
          }

          if (collection === "savingGoalTransactions") {
            const oldContribution = savingContribution(previous as unknown as SavingGoalTransaction);
            const nextTransaction = updatedList.find((item) => item.id === id) as unknown as SavingGoalTransaction;
            const newContribution = savingContribution(nextTransaction);
            let goals = applySavingDelta(state.savingGoals, oldContribution.goalId, -oldContribution.amount);
            goals = applySavingDelta(goals, newContribution.goalId, newContribution.amount);
            next.savingGoals = goals;
          }

          return next;
        }),
      deleteRecord: (collection, id) =>
        set((state) => {
          const list = ((state[collection] as unknown[]) ?? []) as Array<Record<string, unknown>>;
          const previous = list.find((item) => item.id === id);
          const next: Partial<WorkbenchState> = {
            [collection]: list.filter((item) => item.id !== id)
          } as Partial<WorkbenchState>;

          if (collection === "transactions") {
            const contribution = transactionContribution(previous as unknown as LedgerTransaction);
            next.budgetBuckets = applyBudgetDelta(state, contribution.bucketId, -contribution.amount);
          }

          if (collection === "savingGoalTransactions") {
            const contribution = savingContribution(previous as unknown as SavingGoalTransaction);
            next.savingGoals = applySavingDelta(state.savingGoals, contribution.goalId, -contribution.amount);
          }

          return next;
        }),
      toggleTodo: (id) =>
        set((state) => ({
          todos: state.todos.map((todo) =>
            todo.id === id
              ? {
                  ...todo,
                  completed: !todo.completed,
                  completedAt: todo.completed ? undefined : now(),
                  updatedAt: now()
                }
              : todo
          )
        })),
      updateSettings: (patch) =>
        set((state) => ({
          settings: {
            ...state.settings,
            ...patch
          }
        })),
      updateWeather: (patch) =>
        set((state) => ({
          weather: {
            ...state.weather,
            ...patch,
            updatedAt: patch.updatedAt ?? now()
          }
        })),
      runAIParse: (rawText) =>
        set((state) => ({
          aiResult: parseLedgerText(rawText, state.accounts[0]?.id, state.budgetBuckets)
        })),
      updateAIParsedTransaction: (id, patch) =>
        set((state) => {
          if (!state.aiResult) return {};
          return {
            aiResult: {
              ...state.aiResult,
              parsedTransactions: state.aiResult.parsedTransactions.map((item) =>
                item.id === id ? { ...item, ...patch } : item
              )
            }
          };
        }),
      confirmAITransaction: (id) => {
        const parsed = get().aiResult?.parsedTransactions.find((item) => item.id === id);
        if (!parsed) return;
        get().addRecord("transactions", parsedToTransaction(parsed));
        set((state) => {
          if (!state.aiResult) return {};
          const remaining = state.aiResult.parsedTransactions.filter((item) => item.id !== id);
          return {
            aiResult: {
              ...state.aiResult,
              parsedTransactions: remaining,
              confirmationStatus: remaining.length ? "needs-confirmation" : "confirmed"
            }
          };
        });
      },
      clearAIResult: () => set({ aiResult: undefined }),
      recalculateCurrentBudget: (monthlyIncome) =>
        set((state) => {
          const month = monthKey();
          const planId = state.budgetPlans.find((plan) => plan.month === month)?.id ?? makeId("budget-plan");
          const ratios = state.settings.budgetRatios;
          const names = state.settings.budgetBucketNames;
          const plan = {
            id: planId,
            month,
            monthlyIncome,
            totalBudget: monthlyIncome,
            createdAt: now(),
            updatedAt: now()
          };
          const budgetBuckets = ratios.map((ratio, index) => {
            const plannedAmount = Math.round(monthlyIncome * (ratio / 100));
            const old = state.budgetBuckets.find((bucket) => bucket.planId === planId && bucket.name === names[index]);
            const usedAmount = old?.usedAmount ?? 0;
            return {
              id: old?.id ?? makeId("bucket"),
              planId,
              name: names[index],
              ratio,
              plannedAmount,
              usedAmount,
              remainingAmount: Math.max(0, plannedAmount - usedAmount),
              createdAt: old?.createdAt ?? now(),
              updatedAt: now()
            };
          });

          return {
            budgetPlans: [plan, ...state.budgetPlans.filter((item) => item.id !== planId)],
            budgetBuckets: [
              ...budgetBuckets,
              ...state.budgetBuckets.filter((bucket) => bucket.planId !== planId)
            ]
          };
        }),
      addSavingGoalTransaction: (transaction) => {
        get().addRecord("savingGoalTransactions", transaction);
      },
      toggleReminderRule: (id) =>
        set((state) => ({
          reminderRules: state.reminderRules.map((rule) =>
            rule.id === id ? { ...rule, enabled: !rule.enabled, updatedAt: now() } : rule
          )
        })),
      toggleNewsSaved: (id) =>
        set((state) => ({
          newsBriefs: state.newsBriefs.map((item) =>
            item.id === id ? { ...item, isSaved: !item.isSaved, updatedAt: now() } : item
          )
        })),
      toggleNewsRead: (id) =>
        set((state) => ({
          newsBriefs: state.newsBriefs.map((item) =>
            item.id === id ? { ...item, isRead: !item.isRead, updatedAt: now() } : item
          )
        })),
      replaceData: (data) =>
        set((state) => ({
          ...state,
          ...pickWorkbenchData(data)
        })),
      clearDemoData: () =>
        set((state) => ({
          ...state,
          ...cleanLocalData({
            ...state,
            settings: {
              ...state.settings,
              demoDataEnabled: false,
              demoDataNoticeSeen: true
            }
          })
        })),
      restoreDemoData: () =>
        set((state) => ({
          ...state,
          ...demoWorkbenchData,
          settings: {
            ...demoWorkbenchData.settings,
            demoDataEnabled: true,
            demoDataNoticeSeen: true
          }
        }))
    }),
    {
      name: storageKeys.workbench,
      storage: createJSONStorage(() => jsonStorage),
      version: 1,
      migrate: (persistedState, version) => {
        if (version < 1) {
          return migratePersistedState(persistedState as Partial<WorkbenchData>);
        }
        return persistedState as Partial<WorkbenchData>;
      },
      partialize: (state) => pickWorkbenchData(state)
    }
  )
);
