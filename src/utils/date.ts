import dayjs from "dayjs";
import "dayjs/locale/zh-cn";

dayjs.locale("zh-cn");

export const todayISO = () => dayjs().format("YYYY-MM-DD");

export const monthKey = (date = todayISO()) => dayjs(date).format("YYYY-MM");

export const friendlyDate = (date = todayISO()) => dayjs(date).format("M月D日 dddd");

export const daysBetween = (from: string, to: string) => dayjs(to).diff(dayjs(from), "day");

export const daysUntil = (date: string, from = todayISO()) => dayjs(date).startOf("day").diff(dayjs(from).startOf("day"), "day");

export const isSameDay = (a: string, b = todayISO()) => dayjs(a).isSame(dayjs(b), "day");

export const isSameMonth = (date: string, month = monthKey()) => dayjs(date).format("YYYY-MM") === month;

export const addDays = (date: string, count: number) => dayjs(date).add(count, "day").format("YYYY-MM-DD");

export const weekdayDates = (date = todayISO()) => {
  const start = dayjs(date).startOf("week").add(1, "day");
  return Array.from({ length: 7 }, (_, index) => start.add(index, "day").format("YYYY-MM-DD"));
};

export const monthDates = (date = todayISO()) => {
  const start = dayjs(date).startOf("month");
  const length = dayjs(date).daysInMonth();
  return Array.from({ length }, (_, index) => start.add(index, "day").format("YYYY-MM-DD"));
};
