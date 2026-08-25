import React, { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Pencil, Plus, Trash2 } from "lucide-react-native";
import {
  Card,
  ConfirmModal,
  EmptyState,
  MiniBarChart,
  ModuleFormModal,
  Pill,
  ProgressBar,
  SectionTitle,
  SegmentedControl,
  SoftButton
} from "@/components/ui";
import { useWorkbenchStore } from "@/store/useWorkbenchStore";
import { theme } from "@/theme";
import { WeightRecord } from "@/types/models";
import { hasWeightGoal } from "@/utils/dataState";
import { todayISO } from "@/utils/date";
import {
  changeFromPriorRecord,
  collapseRecordsByDay,
  filterTrendByRange,
  formatWeightDelta,
  formatWeightValue,
  parseWeightGoalInput,
  parseWeightInput,
  sortWeightRecordsDesc,
  suggestedStartWeight,
  weightProgress,
  weightTrendStats,
  type WeightTrendRange
} from "@/utils/weight";

const RECENT_LIMIT = 5;

const formatDisplayDate = (recordDate: string) => {
  const [year, month, day] = recordDate.split("-");
  return `${Number(month)}月${Number(day)}日`;
};

export const WeightPanel = () => {
  const weightGoal = useWorkbenchStore((state) => state.weightGoal);
  const weightRecords = useWorkbenchStore((state) => state.weightRecords);
  const addWeightRecord = useWorkbenchStore((state) => state.addWeightRecord);
  const updateWeightRecord = useWorkbenchStore((state) => state.updateWeightRecord);
  const deleteWeightRecord = useWorkbenchStore((state) => state.deleteWeightRecord);
  const saveWeightGoal = useWorkbenchStore((state) => state.saveWeightGoal);

  const unit = weightGoal.unit;
  const progress = useMemo(() => weightProgress(weightGoal, weightRecords), [weightGoal, weightRecords]);
  const trendStats = useMemo(() => weightTrendStats(weightGoal, weightRecords), [weightGoal, weightRecords]);
  const recentRecords = useMemo(() => sortWeightRecordsDesc(weightRecords).slice(0, RECENT_LIMIT), [weightRecords]);
  const allRecordsDesc = useMemo(() => sortWeightRecordsDesc(weightRecords), [weightRecords]);

  const dailyPoints = useMemo(() => collapseRecordsByDay(weightRecords), [weightRecords]);
  const [trendRange, setTrendRange] = useState<WeightTrendRange>("7天");
  const trendPoints = useMemo(() => filterTrendByRange(dailyPoints, trendRange), [dailyPoints, trendRange]);

  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<WeightRecord | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [recordDraft, setRecordDraft] = useState({ recordDate: todayISO(), weight: "", note: "" });
  const [goalDraft, setGoalDraft] = useState({ startWeight: "", targetWeight: "", unit: "kg" as "kg" | "jin" });
  const [recordError, setRecordError] = useState("");
  const [goalError, setGoalError] = useState("");
  const [savingRecord, setSavingRecord] = useState(false);
  const [savingGoal, setSavingGoal] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const openRecordModal = (record?: WeightRecord) => {
    setRecordError("");
    if (record) {
      setEditingId(record.id);
      setRecordDraft({
        recordDate: record.recordDate,
        weight: formatWeightValue(record.weight),
        note: record.note ?? ""
      });
    } else {
      setEditingId(null);
      setRecordDraft({ recordDate: todayISO(), weight: "", note: "" });
    }
    setRecordModalOpen(true);
  };

  const openGoalModal = () => {
    const start = suggestedStartWeight(weightGoal, weightRecords);
    setGoalError("");
    setGoalDraft({
      startWeight: start > 0 ? formatWeightValue(start) : "",
      targetWeight: weightGoal.targetWeight > 0 ? formatWeightValue(weightGoal.targetWeight) : "",
      unit: weightGoal.unit
    });
    setGoalModalOpen(true);
  };

  const submitRecord = () => {
    if (savingRecord) return;
    const parsed = parseWeightInput(recordDraft.weight);
    if (!parsed.ok) {
      setRecordError(parsed.error);
      return;
    }
    if (!recordDraft.recordDate.trim()) {
      setRecordError("请选择日期");
      return;
    }

    setSavingRecord(true);
    const payload = {
      weight: parsed.weight,
      recordDate: recordDraft.recordDate.trim(),
      note: recordDraft.note.trim()
    };

    if (editingId) {
      updateWeightRecord(editingId, payload);
    } else {
      addWeightRecord(payload);
    }

    setSavingRecord(false);
    setRecordModalOpen(false);
    setEditingId(null);
  };

  const submitGoal = () => {
    if (savingGoal) return;
    const parsed = parseWeightGoalInput(goalDraft.startWeight, goalDraft.targetWeight);
    if (!parsed.ok) {
      setGoalError(parsed.error);
      return;
    }

    setSavingGoal(true);
    saveWeightGoal({
      startWeight: parsed.startWeight,
      targetWeight: parsed.targetWeight,
      unit: goalDraft.unit
    });
    setSavingGoal(false);
    setGoalModalOpen(false);
  };

  const confirmDelete = () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    deleteWeightRecord(deleteTarget.id);
    setDeleting(false);
    setDeleteTarget(null);
  };

  const renderRecordRow = (record: WeightRecord, compact = false) => {
    const delta = changeFromPriorRecord(record, weightRecords);
    return (
      <View key={record.id} style={[styles.recordRow, compact && styles.recordRowCompact]}>
        <View style={styles.recordMain}>
          <Text style={styles.recordDate}>{formatDisplayDate(record.recordDate)}</Text>
          <Text style={styles.recordWeight}>{formatWeightValue(record.weight)} {unit}</Text>
          <Text style={styles.recordDelta}>{formatWeightDelta(delta, unit)}</Text>
          {record.note ? <Text style={styles.recordNote}>{record.note}</Text> : null}
        </View>
        <View style={styles.recordActions}>
          <Pressable accessibilityRole="button" accessibilityLabel="编辑" hitSlop={8} onPress={() => openRecordModal(record)} style={styles.iconBtn}>
            <Pencil size={16} color={theme.color.cocoa} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="删除" hitSlop={8} onPress={() => setDeleteTarget(record)} style={styles.iconBtn}>
            <Trash2 size={16} color={theme.color.danger} />
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <>
      <Card tone="yellow" style={styles.hero}>
        <Text style={styles.heroTitle}>记录每一次变化，慢慢靠近目标。</Text>
        <View style={styles.heroActions}>
          <SoftButton
            label={progress.loggedToday ? "+ 再记一条" : "+ 记录体重"}
            icon={<Plus size={16} color={theme.color.cocoa} />}
            onPress={() => openRecordModal()}
          />
          {!progress.loggedToday ? (
            <Pill tone="pink">今天还没有记录体重</Pill>
          ) : (
            <Pill tone="mint">今日已记录 ✓</Pill>
          )}
        </View>
      </Card>

      <Card tone="pink" style={styles.currentCard}>
        <View style={styles.currentRow}>
          <View style={styles.currentMain}>
            <Text style={styles.statLabel}>当前体重</Text>
            <Text style={styles.statValue} numberOfLines={1}>
              {progress.hasRecords && progress.current !== null
                ? `${formatWeightValue(progress.current)} ${unit}`
                : `-- ${unit}`}
            </Text>
            {!progress.hasRecords ? <Text style={styles.statHint}>还没有体重记录</Text> : null}
          </View>
          <View style={styles.streakBox}>
            <Text style={styles.statLabel}>连续打卡</Text>
            <Text style={styles.streakValue}>{progress.streak} 天</Text>
          </View>
        </View>
      </Card>

      <View style={styles.dualRow}>
        <Card tone="mint" style={styles.dualCard}>
          <Text style={styles.statLabel}>目标进度</Text>
          {progress.invalidGoal ? (
            <>
              <Text style={styles.dualValue}>请重新设置有效目标</Text>
              <SoftButton label="设置目标" onPress={openGoalModal} variant="ghost" />
            </>
          ) : progress.hasGoal && progress.hasRecords && progress.percent !== null ? (
            <>
              <Text style={styles.dualValue}>{progress.percent}%</Text>
              {progress.goalReached ? (
                <Text style={styles.statHint}>已达到目标</Text>
              ) : (
                <Text style={styles.statHint}>
                  还差 {progress.remaining?.toFixed(1)} {unit}
                </Text>
              )}
              <ProgressBar value={progress.percent} tone="mint" />
            </>
          ) : (
            <>
              <Text style={styles.dualValue}>{!hasWeightGoal(weightGoal) ? "尚未设置目标" : "暂无进度"}</Text>
              {!hasWeightGoal(weightGoal) ? <SoftButton label="设置目标" onPress={openGoalModal} variant="ghost" /> : null}
            </>
          )}
        </Card>
        <Card tone="yellow" style={styles.stageCard}>
          <Text style={styles.statLabel}>阶段目标</Text>
          {hasWeightGoal(weightGoal) ? (
            <>
              <Text style={styles.dualValue}>
                {formatWeightValue(weightGoal.startWeight)} → {formatWeightValue(weightGoal.targetWeight)} {unit}
              </Text>
              <SoftButton label="修改目标" onPress={openGoalModal} variant="ghost" />
            </>
          ) : (
            <>
              <Text style={styles.dualValue}>尚未设置</Text>
              <SoftButton label="设置目标" onPress={openGoalModal} variant="secondary" />
            </>
          )}
        </Card>
      </View>

      {progress.hasRecords ? (
        <View style={styles.statGrid}>
          <Card tone="sky" style={styles.miniStat}>
            <Text style={styles.miniLabel}>较上次</Text>
            <Text style={styles.miniValue}>
              {trendStats.sinceLast !== null ? formatWeightDelta(trendStats.sinceLast, unit) : "--"}
            </Text>
          </Card>
          <Card tone="yellow" style={styles.miniStat}>
            <Text style={styles.miniLabel}>近7天</Text>
            <Text style={styles.miniValue}>
              {trendStats.last7Days !== null ? formatWeightDelta(trendStats.last7Days, unit) : "--"}
            </Text>
          </Card>
          <Card tone="mint" style={styles.miniStat}>
            <Text style={styles.miniLabel}>累计</Text>
            <Text style={styles.miniValue}>
              {trendStats.total !== null ? formatWeightDelta(trendStats.total, unit) : "--"}
            </Text>
          </Card>
        </View>
      ) : null}

      <Card style={styles.trendCard}>
        <SectionTitle title="体重趋势" subtitle="同一天多次记录时，趋势取当天最后一条" />
        {dailyPoints.length === 0 ? (
          <EmptyState
            title="还没有体重记录"
            description="记录两次及以上体重后，这里会显示你的真实变化趋势。"
          />
        ) : dailyPoints.length === 1 ? (
          <EmptyState
            title="再记录一天即可看到趋势"
            description={`${formatDisplayDate(dailyPoints[0].recordDate)} · ${formatWeightValue(dailyPoints[0].weight)} ${unit}`}
          />
        ) : (
          <>
            <SegmentedControl options={["7天", "30天", "全部"]} value={trendRange} onChange={(value) => setTrendRange(value as WeightTrendRange)} />
            {trendPoints.length >= 2 ? (
              <MiniBarChart
                compact
                values={trendPoints.map((item) => item.weight)}
                labels={trendPoints.map((item) => item.recordDate.slice(5))}
              />
            ) : (
              <Text style={styles.rangeHint}>当前时间范围内记录不足，可切换到「全部」查看。</Text>
            )}
          </>
        )}
      </Card>

      <Card style={styles.historyCard}>
        <SectionTitle
          title="最近记录"
          subtitle={weightRecords.length ? `共 ${weightRecords.length} 条` : "真实体重历史"}
          right={
            weightRecords.length > RECENT_LIMIT ? (
              <SoftButton label="查看全部" onPress={() => setHistoryModalOpen(true)} variant="ghost" />
            ) : undefined
          }
        />
        {recentRecords.length ? (
          <View style={styles.recordList}>{recentRecords.map((record) => renderRecordRow(record))}</View>
        ) : (
          <EmptyState title="还没有体重记录" description="点击上方「记录体重」添加第一条真实记录。" />
        )}
      </Card>

      <ModuleFormModal
        visible={recordModalOpen}
        title={editingId ? "编辑体重记录" : "记录体重"}
        subtitle="保存后立即更新当前体重、进度与趋势"
        fields={[
          { name: "weight", label: "体重 *", type: "number", placeholder: "例如 67.8" },
          { name: "recordDate", label: "日期 *", type: "date", placeholder: "YYYY-MM-DD" },
          { name: "note", label: "备注", type: "multiline", placeholder: "可选" }
        ]}
        values={recordDraft}
        onChange={(values) => {
          setRecordDraft(values as typeof recordDraft);
          setRecordError("");
        }}
        onClose={() => {
          if (savingRecord) return;
          setRecordModalOpen(false);
          setEditingId(null);
        }}
        onSubmit={submitRecord}
        submitLabel={editingId ? "保存修改" : "保存记录"}
        error={recordError}
        saving={savingRecord}
      />

      <ModuleFormModal
        visible={goalModalOpen}
        title="设置体重目标"
        subtitle="起始体重默认采用最早记录，也可手动调整"
        fields={[
          { name: "startWeight", label: "起始体重 *", type: "number" },
          { name: "targetWeight", label: "目标体重 *", type: "number" },
          { name: "unit", label: "单位", type: "select", options: ["kg", "jin"] }
        ]}
        values={goalDraft}
        onChange={(values) => {
          setGoalDraft(values as typeof goalDraft);
          setGoalError("");
        }}
        onClose={() => {
          if (savingGoal) return;
          setGoalModalOpen(false);
        }}
        onSubmit={submitGoal}
        submitLabel="保存目标"
        error={goalError}
        saving={savingGoal}
      />

      <ConfirmModal
        visible={Boolean(deleteTarget)}
        title="删除体重记录"
        message="确定删除这条体重记录吗？相关统计会立即重新计算。"
        confirmLabel="删除"
        onClose={() => {
          if (deleting) return;
          setDeleteTarget(null);
        }}
        onConfirm={confirmDelete}
        saving={deleting}
      />

      <HistoryModal
        visible={historyModalOpen}
        records={allRecordsDesc}
        unit={unit}
        onClose={() => setHistoryModalOpen(false)}
        renderRow={renderRecordRow}
      />
    </>
  );
};

const HistoryModal = ({
  visible,
  records,
  unit,
  onClose,
  renderRow
}: {
  visible: boolean;
  records: WeightRecord[];
  unit: string;
  onClose: () => void;
  renderRow: (record: WeightRecord) => React.ReactNode;
}) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <View style={styles.historyOverlay}>
      <Pressable accessibilityRole="button" accessibilityLabel="关闭" style={styles.modalBackdrop} onPress={onClose} />
      <View style={styles.historyCardModal}>
        <Text style={styles.historyTitle}>全部体重记录</Text>
        <Text style={styles.historySubtitle}>{records.length} 条 · {unit}</Text>
        <ScrollView style={styles.historyScroll} contentContainerStyle={styles.recordList}>
          {records.map((record) => renderRow(record))}
        </ScrollView>
        <SoftButton label="关闭" onPress={onClose} variant="secondary" />
      </View>
    </View>
  </Modal>
);

const styles = StyleSheet.create({
  hero: {
    gap: theme.spacing.sm,
    padding: 12
  },
  heroTitle: {
    color: theme.color.cocoa,
    fontSize: theme.text.body,
    fontWeight: "700",
    lineHeight: 22
  },
  heroActions: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  currentCard: {
    padding: 12
  },
  currentRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    justifyContent: "space-between"
  },
  currentMain: {
    flex: 1,
    minWidth: 0
  },
  streakBox: {
    alignItems: "flex-end",
    flexShrink: 0
  },
  statLabel: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.small,
    fontWeight: "700"
  },
  statValue: {
    color: theme.color.cocoa,
    fontSize: 22,
    fontWeight: "900",
    marginTop: 4
  },
  statHint: {
    color: theme.color.roseText,
    fontSize: theme.text.small,
    marginTop: 4
  },
  streakValue: {
    color: theme.color.roseText,
    fontSize: theme.text.body,
    fontWeight: "800",
    marginTop: 2
  },
  dualRow: {
    flexDirection: "row",
    gap: 8
  },
  dualCard: {
    flex: 48,
    gap: 4,
    minWidth: 0,
    padding: 12
  },
  stageCard: {
    flex: 52,
    gap: 4,
    minWidth: 0,
    padding: 12
  },
  dualValue: {
    color: theme.color.cocoa,
    fontSize: 20,
    fontWeight: "900",
    marginTop: 4
  },
  statGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  miniStat: {
    flex: 1,
    gap: 4,
    minWidth: 96,
    padding: 10
  },
  miniLabel: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.tiny,
    fontWeight: "700"
  },
  miniValue: {
    color: theme.color.cocoa,
    fontSize: theme.text.body,
    fontWeight: "800"
  },
  trendCard: {
    gap: theme.spacing.sm,
    padding: 12
  },
  rangeHint: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.small,
    lineHeight: 20,
    marginTop: 8
  },
  historyCard: {
    padding: 12
  },
  recordList: {
    gap: 8
  },
  recordRow: {
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.72)",
    borderColor: theme.color.line,
    borderRadius: theme.radius.md,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    padding: 10
  },
  recordRowCompact: {},
  recordMain: {
    flex: 1,
    gap: 2,
    minWidth: 0
  },
  recordDate: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.small,
    fontWeight: "700"
  },
  recordWeight: {
    color: theme.color.cocoa,
    fontSize: theme.text.title,
    fontWeight: "900"
  },
  recordDelta: {
    color: theme.color.roseText,
    fontSize: theme.text.small,
    fontWeight: "700"
  },
  recordNote: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.small,
    marginTop: 2
  },
  recordActions: {
    flexDirection: "row",
    gap: 4
  },
  iconBtn: {
    alignItems: "center",
    backgroundColor: theme.color.cream,
    borderRadius: theme.radius.sm,
    height: 40,
    justifyContent: "center",
    width: 40
  },
  historyOverlay: {
    alignItems: "center",
    backgroundColor: "rgba(70, 45, 35, 0.38)",
    flex: 1,
    justifyContent: "center",
    padding: 16
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject
  },
  historyCardModal: {
    backgroundColor: theme.color.white,
    borderColor: theme.color.line,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    gap: theme.spacing.sm,
    maxHeight: "88%",
    padding: theme.spacing.lg,
    width: "100%"
  },
  historyTitle: {
    color: theme.color.cocoa,
    fontSize: theme.text.title,
    fontWeight: "900"
  },
  historySubtitle: {
    color: theme.color.cocoaSoft,
    fontSize: theme.text.small
  },
  historyScroll: {
    maxHeight: 420
  }
});