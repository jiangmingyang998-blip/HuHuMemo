export type ModuleId = "dashboard" | "life" | "pets" | "finance" | "work" | "settings";

export type MealType = "早餐" | "午餐" | "晚餐" | "加餐";
export type BodyPart = "肩背" | "腰腹" | "臀腿" | "有氧HIIT";
export type TransactionType = "income" | "expense" | "transfer";
export type TransactionStatus = "draft" | "confirmed";
export type SavingGoalStatus = "active" | "completed" | "archived";
export type ShiftType = "白班" | "夜班" | "休息" | "请假" | "加班";
export type Priority = "低" | "中" | "高";
export type ReminderType =
  | "period"
  | "anniversary"
  | "pet-bath"
  | "pet-deworm"
  | "todo"
  | "budget"
  | "news";

export interface EntityBase {
  id: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface WeightGoal {
  startWeight: number;
  targetWeight: number;
  unit: "kg" | "jin";
}

export interface WeightRecord extends EntityBase {
  recordDate: string;
  weight: number;
  note?: string;
}

export interface MealRecord extends EntityBase {
  mealType: MealType;
  foodName: string;
  quantity: string;
  calories: number;
  mealDate: string;
  note?: string;
}

export interface TrainingRecord extends EntityBase {
  trainingDate: string;
  bodyPart: BodyPart;
  duration: number;
  completed: boolean;
  note?: string;
  bilibiliUrl?: string;
  templateId?: string;
}

export interface PeriodRecord extends EntityBase {
  startDate: string;
  endDate?: string;
  cycleLength?: number;
  symptoms?: string;
  mood?: string;
  note?: string;
}

export interface SexRecord extends EntityBase {
  recordDate: string;
  note?: string;
  tags?: string[];
}

export interface Anniversary extends EntityBase {
  title: string;
  date: string;
  type: "正数日" | "倒数日";
  repeatType: "none" | "yearly" | "lunar-reserved";
  reminderEnabled: boolean;
  reminderDaysBefore: number;
  note?: string;
}

export interface OutfitRecord extends EntityBase {
  date: string;
  city: string;
  weather: string;
  temperature: number;
  uvIndex: number;
  outfitSuggestion: string;
  actualOutfit?: string;
  note?: string;
}

export interface Pet extends EntityBase {
  name: string;
  avatar?: string;
  type: string;
  breed: string;
  gender: string;
  birthday: string;
  adoptionDate: string;
  neutered: boolean;
  note?: string;
}

export interface PetExpense extends EntityBase {
  petId: string;
  amount: number;
  category: string;
  expenseDate: string;
  note?: string;
  receiptImage?: string;
}

export interface PetWeightRecord extends EntityBase {
  petId: string;
  weight: number;
  recordDate: string;
  note?: string;
}

export interface PetBathRecord extends EntityBase {
  petId: string;
  bathDate: string;
  bathType: string;
  amount: number;
  nextReminderDate: string;
  note?: string;
}

export interface PetDewormRecord extends EntityBase {
  petId: string;
  dewormType: "体内" | "体外";
  medicineName: string;
  dosage: string;
  amount: number;
  dewormDate: string;
  nextReminderDate: string;
  note?: string;
}

export interface Account extends EntityBase {
  name: string;
  type: "cash" | "card" | "digital";
  balance: number;
}

export interface LedgerTransaction extends EntityBase {
  type: TransactionType;
  amount: number;
  category: string;
  accountId: string;
  budgetBucketId?: string;
  date: string;
  note?: string;
  sourceType: "manual" | "ai";
  aiRawText?: string;
  status: TransactionStatus;
}

export interface BudgetPlan extends EntityBase {
  month: string;
  monthlyIncome: number;
  totalBudget: number;
}

export interface BudgetBucket extends EntityBase {
  planId: string;
  name: string;
  ratio: number;
  plannedAmount: number;
  usedAmount: number;
  remainingAmount: number;
}

export interface SavingGoal extends EntityBase {
  title: string;
  targetAmount: number;
  savedAmount: number;
  targetDate: string;
  coverImage?: string;
  note?: string;
  status: SavingGoalStatus;
}

export interface SavingGoalTransaction extends EntityBase {
  goalId: string;
  type: "deposit" | "withdraw";
  amount: number;
  date: string;
  sourceAccountId?: string;
  note?: string;
}

export interface Shift extends EntityBase {
  date: string;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  shiftType: ShiftType;
  hourlyRate?: number;
  overtimeMinutes: number;
  allowance: number;
  deduction: number;
  note?: string;
}

export interface Todo extends EntityBase {
  title: string;
  description?: string;
  date: string;
  dueTime?: string;
  priority: Priority;
  category: string;
  completed: boolean;
  completedAt?: string;
  repeatRule?: string;
  note?: string;
}

export interface NewsBrief extends EntityBase {
  publishDate: string;
  title: string;
  summary: string;
  category: "经济" | "政治" | "社会" | "国际";
  sourceName: string;
  sourceUrl: string;
  publishedAt: string;
  isRead: boolean;
  isSaved: boolean;
  importanceLevel: 1 | 2 | 3 | 4 | 5;
}

export interface ReminderRule extends EntityBase {
  type: ReminderType;
  title: string;
  enabled: boolean;
  time: string;
  daysBefore: number;
}

export interface ReminderInstance {
  id: string;
  type: ReminderType;
  title: string;
  dueDate: string;
  description: string;
  severity: "soft" | "normal" | "urgent";
}

export interface WeatherSnapshot {
  city: string;
  weather: string;
  temperature: number;
  feelsLike: number;
  uvIndex: number;
  rainChance: number;
  windLevel: string;
  outfitSuggestion: string;
  updatedAt: string;
  configured?: boolean;
}

export interface AIParsedTransaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  accountId?: string;
  budgetBucketId?: string;
  date: string;
  note: string;
  confidence: number;
  missingFields: string[];
}

export interface AILedgerParseResult {
  rawText: string;
  parsedTransactions: AIParsedTransaction[];
  confidence: number;
  missingFields: string[];
  confirmationStatus: "idle" | "needs-confirmation" | "confirmed";
}

export interface AppSettings {
  themeMode: "cream-star";
  city: string;
  weightUnit: "kg" | "jin";
  defaultHourlyRate: number;
  defaultNewsPushTime: string;
  privateModeEnabled: boolean;
  biometricReserved: boolean;
  demoDataEnabled?: boolean;
  demoDataNoticeSeen?: boolean;
  budgetRatios: [number, number, number, number];
  budgetBucketNames: [string, string, string, string];
}

export type CollectionKey =
  | "accounts"
  | "weightRecords"
  | "mealRecords"
  | "trainingRecords"
  | "periodRecords"
  | "sexRecords"
  | "anniversaries"
  | "outfitRecords"
  | "pets"
  | "petExpenses"
  | "petWeightRecords"
  | "petBathRecords"
  | "petDewormRecords"
  | "transactions"
  | "budgetPlans"
  | "budgetBuckets"
  | "savingGoals"
  | "savingGoalTransactions"
  | "shifts"
  | "todos"
  | "newsBriefs"
  | "reminderRules";

export interface WorkbenchData {
  weightGoal: WeightGoal;
  weightRecords: WeightRecord[];
  mealRecords: MealRecord[];
  trainingRecords: TrainingRecord[];
  periodRecords: PeriodRecord[];
  sexRecords: SexRecord[];
  anniversaries: Anniversary[];
  outfitRecords: OutfitRecord[];
  pets: Pet[];
  petExpenses: PetExpense[];
  petWeightRecords: PetWeightRecord[];
  petBathRecords: PetBathRecord[];
  petDewormRecords: PetDewormRecord[];
  accounts: Account[];
  transactions: LedgerTransaction[];
  budgetPlans: BudgetPlan[];
  budgetBuckets: BudgetBucket[];
  savingGoals: SavingGoal[];
  savingGoalTransactions: SavingGoalTransaction[];
  shifts: Shift[];
  todos: Todo[];
  newsBriefs: NewsBrief[];
  reminderRules: ReminderRule[];
  settings: AppSettings;
  weather: WeatherSnapshot;
}
