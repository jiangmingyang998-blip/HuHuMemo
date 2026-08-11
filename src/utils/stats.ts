import dayjs from "dayjs";
import {
  BudgetBucket,
  LedgerTransaction,
  SavingGoal,
  Shift,
  Todo,
  WeightGoal,
  WeightRecord
} from "@/types/models";
import { isSameMonth, monthKey, todayISO } from "@/utils/date";

const numberOrZero = (value: number | undefined) => Number.isFinite(value) ? Number(value) : 0;

export const percent = (value: number, total: number) => {
  if (!total || total <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((value / total) * 100)));
};

export const money = (value: number) => `¥${Number(value || 0).toFixed(0)}`;

export const weightProgress = (goal: WeightGoal, records: WeightRecord[]) => {
  const sorted = [...records].sort((a, b) => b.recordDate.localeCompare(a.recordDate));
  const current = sorted[0]?.weight ?? goal.startWeight;
  const totalLossTarget = goal.startWeight - goal.targetWeight;
  const currentLoss = goal.startWeight - current;
  return {
    current,
    remaining: Math.max(0, current - goal.targetWeight),
    percent: totalLossTarget > 0 ? percent(currentLoss, totalLossTarget) : 0,
    streak: calculateStreak(records.map((item) => item.recordDate))
  };
};

export const calculateStreak = (dates: string[]) => {
  const unique = [...new Set(dates)].sort((a, b) => b.localeCompare(a));
  let cursor = dayjs(todayISO());
  let streak = 0;
  for (const date of unique) {
    if (dayjs(date).isSame(cursor, "day")) {
      streak += 1;
      cursor = cursor.subtract(1, "day");
    }
  }
  return streak;
};

export const mealCaloriesForDate = (records: { mealDate: string; calories: number }[], date = todayISO()) =>
  records.filter((item) => item.mealDate === date).reduce((sum, item) => sum + item.calories, 0);

export const bucketUsage = (bucket: BudgetBucket, transactions: LedgerTransaction[]) => {
  const linked = transactions
    .filter((item) => item.status === "confirmed" && item.type === "expense" && item.budgetBucketId === bucket.id)
    .reduce((sum, item) => sum + item.amount, 0);
  const used = Math.max(bucket.usedAmount, linked);
  return {
    used,
    remaining: Math.max(0, bucket.plannedAmount - used),
    progress: percent(used, bucket.plannedAmount)
  };
};

export const savingGoalProgress = (goal: SavingGoal) => ({
  remaining: Math.max(0, goal.targetAmount - goal.savedAmount),
  progress: percent(goal.savedAmount, goal.targetAmount)
});

export const calculateShiftHours = (shift: Shift) => {
  if (["休息", "请假"].includes(shift.shiftType)) return 0;
  const start = dayjs(`${shift.date} ${shift.startTime}`);
  let end = dayjs(`${shift.date} ${shift.endTime}`);
  if (end.isBefore(start) || end.isSame(start)) end = end.add(1, "day");
  const minutes = Math.max(0, end.diff(start, "minute") - numberOrZero(shift.breakMinutes));
  return minutes / 60;
};

export const calculateShiftIncome = (shift: Shift, defaultRate: number) => {
  const hours = calculateShiftHours(shift);
  const rate = shift.hourlyRate ?? defaultRate;
  const overtimePay = (numberOrZero(shift.overtimeMinutes) / 60) * rate * 1.5;
  return hours * rate + overtimePay + numberOrZero(shift.allowance) - numberOrZero(shift.deduction);
};

export const monthlyShiftSummary = (shifts: Shift[], defaultRate: number, month = monthKey()) => {
  const inMonth = shifts.filter((shift) => isSameMonth(shift.date, month));
  return {
    hours: inMonth.reduce((sum, shift) => sum + calculateShiftHours(shift), 0),
    income: inMonth.reduce((sum, shift) => sum + calculateShiftIncome(shift, defaultRate), 0)
  };
};

export const todoBuckets = (todos: Todo[]) => {
  const today = todayISO();
  return {
    today: todos.filter((todo) => todo.date === today && !todo.completed),
    upcoming: todos.filter((todo) => todo.date > today && !todo.completed),
    overdue: todos.filter((todo) => todo.date < today && !todo.completed),
    done: todos.filter((todo) => todo.completed)
  };
};
