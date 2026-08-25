import { WorkbenchData } from "@/types/models";

/** Production default: schema + settings only, no seeded business records. */
export const emptyWorkbenchData: WorkbenchData = {
  weightGoal: {
    startWeight: 0,
    targetWeight: 0,
    unit: "kg"
  },
  weightRecords: [],
  mealRecords: [],
  trainingRecords: [],
  periodRecords: [],
  sexRecords: [],
  anniversaries: [],
  outfitRecords: [],
  pets: [],
  petExpenses: [],
  petWeightRecords: [],
  petBathRecords: [],
  petDewormRecords: [],
  accounts: [],
  transactions: [],
  budgetPlans: [],
  budgetBuckets: [],
  savingGoals: [],
  savingGoalTransactions: [],
  shifts: [],
  todos: [],
  newsBriefs: [],
  reminderRules: [
    { id: "reminder-1", type: "period", title: "经期提醒", enabled: true, time: "21:00", daysBefore: 2 },
    { id: "reminder-2", type: "anniversary", title: "纪念日提醒", enabled: true, time: "09:00", daysBefore: 3 },
    { id: "reminder-3", type: "pet-bath", title: "宠物洗澡提醒", enabled: true, time: "10:00", daysBefore: 2 },
    { id: "reminder-4", type: "pet-deworm", title: "宠物驱虫提醒", enabled: true, time: "10:00", daysBefore: 3 },
    { id: "reminder-5", type: "todo", title: "待办截止提醒", enabled: true, time: "08:30", daysBefore: 0 },
    { id: "reminder-6", type: "budget", title: "预算超支提醒", enabled: true, time: "20:30", daysBefore: 0 },
    { id: "reminder-7", type: "news", title: "每日资讯推送", enabled: true, time: "08:00", daysBefore: 0 }
  ],
  settings: {
    themeMode: "cream-star",
    city: "",
    weightUnit: "kg",
    defaultHourlyRate: 0,
    defaultNewsPushTime: "08:00",
    privateModeEnabled: true,
    biometricReserved: true,
    demoDataEnabled: false,
    demoDataNoticeSeen: true,
    budgetRatios: [40, 30, 20, 10],
    budgetBucketNames: ["日常生活", "成长与陪伴", "长期储蓄", "快乐备用"]
  },
  weather: {
    city: "",
    weather: "",
    temperature: 0,
    feelsLike: 0,
    uvIndex: 0,
    rainChance: 0,
    windLevel: "",
    outfitSuggestion: "",
    updatedAt: "",
    configured: false
  }
};
