import { Todo } from "@/types/models";

export interface CalendarExportResult {
  status: "shared" | "downloaded" | "cancelled" | "unsupported";
  message: string;
}

type ShareNavigator = Navigator & {
  canShare?: (data: { files?: File[] }) => boolean;
  share?: (data: { files?: File[]; title?: string; text?: string }) => Promise<void>;
};

const pad = (value: number) => String(value).padStart(2, "0");

const escapeICSText = (value: string) =>
  value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");

const safeFileName = (value: string) =>
  value
    .trim()
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, "-")
    .slice(0, 48) || "todo";

const toICSDateTime = (date: Date) =>
  `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}T${pad(date.getHours())}${pad(date.getMinutes())}00`;

const toUTCStamp = (date: Date) =>
  `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;

const parseTodoDate = (todo: Todo) => {
  const [year, month, day] = todo.date.split("-").map((part) => Number(part));
  const match = /^(\d{1,2}):(\d{2})$/.exec(todo.dueTime ?? "");
  const hour = match ? Number(match[1]) : 9;
  const minute = match ? Number(match[2]) : 0;
  const start = new Date(year, month - 1, day, hour, minute, 0);
  const end = new Date(start.getTime() + 30 * 60 * 1000);
  return { start, end };
};

export const createTodoCalendarICS = (todo: Todo) => {
  const { start, end } = parseTodoDate(todo);
  const description = [
    todo.description,
    todo.note,
    `分类：${todo.category}`,
    `优先级：${todo.priority}`,
    "来自个人工作台"
  ]
    .filter(Boolean)
    .join("\\n");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Personal Workbench//Todo Calendar//ZH-CN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:todo-${escapeICSText(todo.id)}@personal-workbench`,
    `DTSTAMP:${toUTCStamp(new Date())}`,
    `DTSTART:${toICSDateTime(start)}`,
    `DTEND:${toICSDateTime(end)}`,
    `SUMMARY:${escapeICSText(todo.title)}`,
    `DESCRIPTION:${escapeICSText(description)}`,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "TRIGGER:-PT10M",
    `DESCRIPTION:${escapeICSText(`提醒：${todo.title}`)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR"
  ].join("\r\n");
};

const downloadICS = (todo: Todo, content: string) => {
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${safeFileName(todo.title)}-${todo.date}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

export const addTodoToDeviceCalendar = async (todo: Todo): Promise<CalendarExportResult> => {
  if (typeof document === "undefined" || typeof Blob === "undefined") {
    return {
      status: "unsupported",
      message: "当前环境不支持生成日历文件。请在手机上的个人工作台里操作。"
    };
  }

  const content = createTodoCalendarICS(todo);
  const fileName = `${safeFileName(todo.title)}-${todo.date}.ics`;

  try {
    if (typeof File !== "undefined" && typeof navigator !== "undefined") {
      const file = new File([content], fileName, { type: "text/calendar" });
      const shareNavigator = navigator as ShareNavigator;
      if (shareNavigator.share && shareNavigator.canShare?.({ files: [file] })) {
        await shareNavigator.share({
          files: [file],
          title: todo.title,
          text: "添加到 iPhone 日历提醒"
        });
        return {
          status: "shared",
          message: "已打开系统分享。请选择日历/Calendar，确认添加提醒。"
        };
      }
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return {
        status: "cancelled",
        message: "已取消添加日历提醒。"
      };
    }
  }

  downloadICS(todo, content);
  return {
    status: "downloaded",
    message: "已生成日历文件。iPhone 上点开下载的 .ics 文件，然后选择添加到日历。"
  };
};
