import {
  BudgetBucket,
  Pet,
  ReminderInstance,
  ReminderRule,
  WorkbenchData
} from "@/types/models";
import { daysUntil, todayISO } from "@/utils/date";
import { bucketUsage } from "@/utils/stats";

const ruleEnabled = (rules: ReminderRule[], type: ReminderRule["type"]) =>
  rules.find((rule) => rule.type === type)?.enabled ?? false;

const petName = (pets: Pet[], id: string) => pets.find((pet) => pet.id === id)?.name ?? "宠物";

const budgetReminder = (bucket: BudgetBucket, transactions: WorkbenchData["transactions"]): ReminderInstance | null => {
  const usage = bucketUsage(bucket, transactions);
  if (usage.progress < 90) return null;
  return {
    id: `budget-${bucket.id}`,
    type: "budget",
    title: `${bucket.name}预算接近上限`,
    dueDate: todayISO(),
    description: `已使用 ${usage.progress}%，剩余 ${usage.remaining.toFixed(0)} 元。`,
    severity: usage.progress >= 100 ? "urgent" : "normal"
  };
};

export const generateReminders = (data: WorkbenchData): ReminderInstance[] => {
  const rules = data.reminderRules;
  const reminders: ReminderInstance[] = [];

  if (ruleEnabled(rules, "anniversary")) {
    data.anniversaries.forEach((item) => {
      const days = daysUntil(item.date);
      if (item.reminderEnabled && days >= 0 && days <= item.reminderDaysBefore) {
        reminders.push({
          id: `anniversary-${item.id}`,
          type: "anniversary",
          title: item.title,
          dueDate: item.date,
          description: days === 0 ? "今天就是纪念日" : `还有 ${days} 天`,
          severity: days === 0 ? "urgent" : "soft"
        });
      }
    });
  }

  if (ruleEnabled(rules, "pet-bath")) {
    data.petBathRecords.forEach((item) => {
      const days = daysUntil(item.nextReminderDate);
      if (days <= 3) {
        reminders.push({
          id: `pet-bath-${item.id}`,
          type: "pet-bath",
          title: `${petName(data.pets, item.petId)}洗澡提醒`,
          dueDate: item.nextReminderDate,
          description: days < 0 ? `已逾期 ${Math.abs(days)} 天` : `还有 ${days} 天`,
          severity: days < 0 ? "urgent" : "normal"
        });
      }
    });
  }

  if (ruleEnabled(rules, "pet-deworm")) {
    data.petDewormRecords.forEach((item) => {
      const days = daysUntil(item.nextReminderDate);
      if (days <= 5) {
        reminders.push({
          id: `pet-deworm-${item.id}`,
          type: "pet-deworm",
          title: `${petName(data.pets, item.petId)}${item.dewormType}驱虫`,
          dueDate: item.nextReminderDate,
          description: days < 0 ? "已经到期，请尽快安排" : `还有 ${days} 天`,
          severity: days <= 0 ? "urgent" : "normal"
        });
      }
    });
  }

  if (ruleEnabled(rules, "todo")) {
    data.todos.filter((todo) => !todo.completed && todo.date <= todayISO()).forEach((todo) => {
      reminders.push({
        id: `todo-${todo.id}`,
        type: "todo",
        title: todo.title,
        dueDate: todo.date,
        description: todo.dueTime ? `截止 ${todo.dueTime}` : "今日待办",
        severity: todo.date < todayISO() ? "urgent" : "normal"
      });
    });
  }

  if (ruleEnabled(rules, "budget")) {
    data.budgetBuckets.forEach((bucket) => {
      const reminder = budgetReminder(bucket, data.transactions);
      if (reminder) reminders.push(reminder);
    });
  }

  if (ruleEnabled(rules, "news")) {
    reminders.push({
      id: "news-daily",
      type: "news",
      title: "每日资讯简报",
      dueDate: todayISO(),
      description: "查看今日权威来源摘要",
      severity: "soft"
    });
  }

  return reminders;
};
