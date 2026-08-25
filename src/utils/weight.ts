import dayjs from "dayjs";
import { WeightGoal, WeightRecord } from "@/types/models";
import { hasWeightGoal } from "@/utils/dataState";
import { todayISO } from "@/utils/date";

export const WEIGHT_MIN = 20;
export const WEIGHT_MAX = 500;

export type WeightTrendRange = "7天" | "30天" | "全部";

export interface WeightProgressResult {
  hasRecords: boolean;
  hasGoal: boolean;
  invalidGoal: boolean;
  goalReached: boolean;
  current: number | null;
  remaining: number | null;
  percent: number | null;
  streak: number;
  loggedToday: boolean;
}

export interface WeightTrendStats {
  sinceLast: number | null;
  last7Days: number | null;
  total: number | null;
}

const percent = (value: number, total: number) => {
  if (!total || total <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((value / total) * 100)));
};

export const compareWeightRecordsDesc = (a: WeightRecord, b: WeightRecord) => {
  const dateCmp = b.recordDate.localeCompare(a.recordDate);
  if (dateCmp !== 0) return dateCmp;
  return (b.createdAt ?? "").localeCompare(a.createdAt ?? "");
};

export const compareWeightRecordsAsc = (a: WeightRecord, b: WeightRecord) => -compareWeightRecordsDesc(a, b);

export const sortWeightRecordsDesc = (records: WeightRecord[]) => [...records].sort(compareWeightRecordsDesc);

export const sortWeightRecordsAsc = (records: WeightRecord[]) => [...records].sort(compareWeightRecordsAsc);

/** Latest record by date, then createdAt — used for current weight. */
export const getLatestWeightRecord = (records: WeightRecord[]) => sortWeightRecordsDesc(records)[0];

/** One point per day: last record of each day (for trend chart). */
export const collapseRecordsByDay = (records: WeightRecord[]) => {
  const sorted = sortWeightRecordsAsc(records);
  const byDay = new Map<string, WeightRecord>();
  for (const record of sorted) {
    byDay.set(record.recordDate, record);
  }
  return [...byDay.values()].sort(compareWeightRecordsAsc);
};

export const filterTrendByRange = (points: WeightRecord[], range: WeightTrendRange) => {
  if (range === "全部") return points;
  const days = range === "7天" ? 7 : 30;
  const cutoff = dayjs(todayISO()).subtract(days - 1, "day").format("YYYY-MM-DD");
  return points.filter((point) => point.recordDate >= cutoff);
};

export const calculateWeightStreak = (records: WeightRecord[]) => {
  const uniqueDates = [...new Set(records.map((item) => item.recordDate))].sort((a, b) => b.localeCompare(a));
  let cursor = dayjs(todayISO());
  let streak = 0;
  for (const date of uniqueDates) {
    if (dayjs(date).isSame(cursor, "day")) {
      streak += 1;
      cursor = cursor.subtract(1, "day");
    } else {
      break;
    }
  }
  return streak;
};

export const hasLoggedWeightToday = (records: WeightRecord[]) =>
  records.some((record) => record.recordDate === todayISO());

export const parseWeightInput = (raw: string) => {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false as const, error: "请输入体重" };
  if (!/^\d+(\.\d+)?$/.test(trimmed)) return { ok: false as const, error: "体重格式不正确" };
  const weight = Number(trimmed);
  if (!Number.isFinite(weight)) return { ok: false as const, error: "体重格式不正确" };
  if (weight <= 0) return { ok: false as const, error: "体重必须大于 0" };
  if (weight < WEIGHT_MIN || weight > WEIGHT_MAX) {
    return { ok: false as const, error: `体重请在 ${WEIGHT_MIN}～${WEIGHT_MAX} kg 范围内` };
  }
  return { ok: true as const, weight };
};

export const parseWeightGoalInput = (startRaw: string, targetRaw: string) => {
  const start = parseWeightInput(startRaw);
  if (!start.ok) return start;
  const target = parseWeightInput(targetRaw);
  if (!target.ok) return target;
  if (start.weight === target.weight) {
    return { ok: false as const, error: "起始体重与目标体重不能相同，请重新设置有效目标" };
  }
  return { ok: true as const, startWeight: start.weight, targetWeight: target.weight };
};

export const formatWeightValue = (weight: number) => {
  const rounded = Math.round(weight * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
};

export const formatWeightDelta = (delta: number | null, unit: string) => {
  if (delta === null) return "起始记录";
  if (Math.abs(delta) < 0.05) return "与上次相同";
  const sign = delta > 0 ? "+" : "";
  return `${sign}${delta.toFixed(1)} ${unit}`;
};

export const changeFromPriorRecord = (record: WeightRecord, all: WeightRecord[]) => {
  const sorted = sortWeightRecordsAsc(all);
  const index = sorted.findIndex((item) => item.id === record.id);
  if (index <= 0) return null;
  return record.weight - sorted[index - 1].weight;
};

export const weightProgress = (goal: WeightGoal, records: WeightRecord[]): WeightProgressResult => {
  const latest = getLatestWeightRecord(records);
  const hasRecords = Boolean(latest);
  const current = latest?.weight ?? null;
  const goalConfigured = hasWeightGoal(goal);
  const invalidGoal =
    goal.startWeight > 0 && goal.targetWeight > 0 && goal.startWeight === goal.targetWeight;
  const streak = hasRecords ? calculateWeightStreak(records) : 0;
  const loggedToday = hasLoggedWeightToday(records);

  if (!hasRecords || !goalConfigured || current === null || invalidGoal) {
    return {
      hasRecords,
      hasGoal: goalConfigured && !invalidGoal,
      invalidGoal,
      goalReached: false,
      current,
      remaining: null,
      percent: null,
      streak,
      loggedToday
    };
  }

  const totalDelta = goal.startWeight - goal.targetWeight;
  const currentDelta = goal.startWeight - current;

  if (totalDelta > 0) {
    const goalReached = current <= goal.targetWeight;
    return {
      hasRecords: true,
      hasGoal: true,
      invalidGoal: false,
      goalReached,
      current,
      remaining: Math.max(0, current - goal.targetWeight),
      percent: goalReached ? 100 : percent(currentDelta, totalDelta),
      streak,
      loggedToday
    };
  }

  if (totalDelta < 0) {
    const gainTarget = goal.targetWeight - goal.startWeight;
    const currentGain = current - goal.startWeight;
    const goalReached = current >= goal.targetWeight;
    return {
      hasRecords: true,
      hasGoal: true,
      invalidGoal: false,
      goalReached,
      current,
      remaining: Math.max(0, goal.targetWeight - current),
      percent: goalReached ? 100 : percent(currentGain, gainTarget),
      streak,
      loggedToday
    };
  }

  return {
    hasRecords: true,
    hasGoal: false,
    invalidGoal: true,
    goalReached: false,
    current,
    remaining: 0,
    percent: null,
    streak,
    loggedToday
  };
};

export const weightTrendStats = (goal: WeightGoal, records: WeightRecord[]): WeightTrendStats => {
  const daily = collapseRecordsByDay(records);
  if (daily.length < 2) {
    return { sinceLast: null, last7Days: null, total: null };
  }

  const latest = daily[daily.length - 1];
  const previous = daily[daily.length - 2];
  const sinceLast = latest.weight - previous.weight;

  const cutoff7 = dayjs(todayISO()).subtract(6, "day").format("YYYY-MM-DD");
  const in7 = daily.filter((point) => point.recordDate >= cutoff7);
  const last7Days = in7.length >= 2 ? in7[in7.length - 1].weight - in7[0].weight : null;

  let total: number | null = null;
  if (hasWeightGoal(goal)) {
    total = latest.weight - goal.startWeight;
  } else if (daily.length >= 2) {
    total = latest.weight - daily[0].weight;
  }

  return { sinceLast, last7Days, total };
};

export const suggestedStartWeight = (goal: WeightGoal, records: WeightRecord[]) => {
  if (goal.startWeight > 0) return goal.startWeight;
  const first = sortWeightRecordsAsc(records)[0];
  return first?.weight ?? 0;
};
