import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Database, Palette, ShieldCheck, Sparkles } from "lucide-react-native";
import {
  Card,
  Pill,
  ScreenScroll,
  SectionTitle,
  SegmentedControl,
  SoftButton,
  SwitchRow
} from "@/components/ui";
import { createBackupPayload, downloadBackup, selectBackupFile } from "@/services/backup";
import { sqliteSchemaDraft } from "@/services/storage";
import { pickWorkbenchData, useWorkbenchStore } from "@/store/useWorkbenchStore";
import { theme } from "@/theme";

const tabs = ["外观", "提醒", "数据与隐私"];

export const SettingsScreen = () => {
  const state = useWorkbenchStore();
  const activeTab = state.activeTabs.settings ?? tabs[0];
  const setActiveTab = state.setActiveTab;

  return (
    <ScreenScroll>
      <SegmentedControl options={tabs} value={activeTab} onChange={(value) => setActiveTab("settings", value)} />
      {activeTab === "外观" ? <ThemePanel /> : null}
      {activeTab === "提醒" ? <ReminderPanel /> : null}
      {activeTab === "数据与隐私" ? <PrivacyPanel /> : null}
    </ScreenScroll>
  );
};

const ThemePanel = () => {
  const state = useWorkbenchStore();

  return (
    <>
      <Card tone="yellow">
        <SectionTitle title="主题与外观" subtitle="奶黄 / 奶白 / 浅粉是当前唯一正式主题，未来可扩展切换" />
        <View style={styles.themeGrid}>
          <ThemeSwatch color={theme.color.cream} label="奶黄色" />
          <ThemeSwatch color={theme.color.white} label="奶白色" />
          <ThemeSwatch color={theme.color.blush} label="浅粉色" />
        </View>
      </Card>
      <Card tone="pink">
        <SectionTitle title="星星人视觉系统" subtitle="图标、边框、标签、空状态和提示组件统一使用星星点缀" />
        <View style={styles.starRow}>
          <Sparkles size={34} color={theme.color.blushDeep} />
          <Palette size={34} color={theme.color.butter} />
          <Sparkles size={34} color={theme.color.mint} />
        </View>
      </Card>
      <Card tone="mint">
        <SectionTitle title="全局单位偏好" subtitle="业务数据请在各模块内配置；这里只保留 App 级偏好" />
        <View style={styles.unitRow}>
          <SoftButton
            label="kg"
            variant={state.settings.weightUnit === "kg" ? "primary" : "secondary"}
            onPress={() => state.updateSettings({ weightUnit: "kg" })}
          />
          <SoftButton
            label="jin"
            variant={state.settings.weightUnit === "jin" ? "primary" : "secondary"}
            onPress={() => state.updateSettings({ weightUnit: "jin" })}
          />
        </View>
        <Text style={styles.helperText}>体重目标与记录仍在「减肥」模块内设置。</Text>
      </Card>
      <Card>
        <SectionTitle title="关于" subtitle="个人工作台 PWA · 本地优先 · 无需账号" />
        <Text style={styles.aboutText}>版本 0.1.0 · 数据保存在本设备 IndexedDB</Text>
      </Card>
    </>
  );
};

const ThemeSwatch = ({ color, label }: { color: string; label: string }) => (
  <View style={styles.swatchCard}>
    <View style={[styles.swatch, { backgroundColor: color }]} />
    <Text style={styles.swatchLabel}>{label}</Text>
  </View>
);

const ReminderPanel = () => {
  const state = useWorkbenchStore();

  return (
    <Card tone="yellow">
      <SectionTitle title="通知与提醒" subtitle="统一提醒总开关；具体业务提醒在各模块内配置" />
      {state.reminderRules.map((rule) => (
        <SwitchRow
          key={rule.id}
          label={rule.title}
          description={`${rule.time} · 提前 ${rule.daysBefore} 天 · ${rule.type}`}
          value={rule.enabled}
          onValueChange={() => state.toggleReminderRule(rule.id)}
        />
      ))}
    </Card>
  );
};

const PrivacyPanel = () => {
  const state = useWorkbenchStore();
  const [backupStatus, setBackupStatus] = useState("");

  const exportBackup = () => {
    downloadBackup(createBackupPayload(pickWorkbenchData(state)));
    setBackupStatus("已生成本地 JSON 备份文件。");
  };

  const importBackup = async () => {
    try {
      const backup = await selectBackupFile();
      state.replaceData(backup.data);
      setBackupStatus(`已恢复 ${backup.exportedAt.slice(0, 10)} 的备份。`);
    } catch (error) {
      setBackupStatus(error instanceof Error ? error.message : "导入失败，请检查备份文件。");
    }
  };

  return (
    <>
      <Card tone="private">
        <SectionTitle title="数据与隐私" subtitle="私密模块保护已接入，生物识别和本地加密留好接口边界" />
        <SwitchRow
          label="启用私密模块保护"
          description="经期与 sex 记录默认需要解锁后展示"
          value={state.settings.privateModeEnabled}
          onValueChange={(value) => state.updateSettings({ privateModeEnabled: value })}
        />
        <SwitchRow
          label="生物识别预留"
          description="后续可接入 Face ID / Touch ID / Android Biometric"
          value={state.settings.biometricReserved}
          onValueChange={(value) => state.updateSettings({ biometricReserved: value })}
        />
      </Card>
      <Card>
        <SectionTitle title="本地存储说明" subtitle="Web 端优先使用 IndexedDB / Dexie，保留 SQLite 迁移草案" />
        <View style={styles.codeBox}>
          <Database size={18} color={theme.color.roseText} />
          <Text style={styles.codeText}>{sqliteSchemaDraft.trim()}</Text>
        </View>
      </Card>
      <Card tone="mint">
        <SectionTitle title="备份与恢复" subtitle="不需要账号，不接云数据库，所有数据继续留在设备本地" />
        <View style={styles.pillRow}>
          <Pill tone="mint">本地优先</Pill>
          <Pill tone="yellow">JSON 导出</Pill>
          <Pill tone="pink">文件导入</Pill>
          <Pill tone="sky">私密表隔离</Pill>
        </View>
        <View style={styles.actionRow}>
          <SoftButton label="导出数据备份" onPress={exportBackup} />
          <SoftButton label="导入数据恢复" onPress={importBackup} variant="secondary" />
          <SoftButton
            label="清除演示数据"
            onPress={() => {
              state.clearDemoData();
              setBackupStatus("已清空演示记录。现在可以从各模块新增自己的真实数据。");
            }}
            variant="danger"
          />
          <SoftButton
            label="恢复演示数据"
            onPress={() => {
              state.restoreDemoData();
              setBackupStatus("已恢复演示数据。");
            }}
            variant="ghost"
          />
        </View>
        {backupStatus ? <Text style={styles.statusText}>{backupStatus}</Text> : null}
      </Card>
    </>
  );
};

const styles = StyleSheet.create({
  themeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.lg
  },
  swatchCard: {
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.72)",
    borderColor: theme.color.line,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    gap: 10,
    padding: theme.spacing.lg,
    width: 150
  },
  swatch: {
    borderColor: theme.color.line,
    borderRadius: 999,
    borderWidth: 1,
    height: 54,
    width: 54
  },
  swatchLabel: {
    color: theme.color.cocoa,
    fontWeight: "900"
  },
  starRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: theme.spacing.lg
  },
  unitRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm
  },
  helperText: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.small,
    lineHeight: 20,
    marginTop: theme.spacing.md
  },
  aboutText: {
    color: theme.color.cocoa,
    fontSize: theme.text.body,
    lineHeight: 22
  },
  codeBox: {
    backgroundColor: "#FFF9EF",
    borderColor: theme.color.line,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    flexDirection: "row",
    gap: theme.spacing.md,
    padding: theme.spacing.md
  },
  codeText: {
    color: theme.color.cocoaSoft,
    flex: 1,
    fontFamily: "monospace",
    fontSize: theme.text.small,
    lineHeight: 18
  },
  pillRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginVertical: theme.spacing.md
  },
  actionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm
  },
  statusText: {
    color: theme.color.roseText,
    fontSize: theme.text.small,
    fontWeight: "800",
    marginTop: theme.spacing.md
  }
});
