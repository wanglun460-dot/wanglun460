import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  bitable,
  FieldType,
  type IFieldMeta,
  type IOpenCellValue,
  type IOpenSingleSelect,
  type IRecord,
  type ITable,
  type ITableMeta,
  ToastType,
} from '@lark-base-open/js-sdk';

const MARK_FIELD_NAME = '重复订单标记';
const DUPLICATE_OPTION_NAME = '重复';
const HIGHLIGHT_OPTION_NAME = '高亮';
const DUPLICATE_OPTION_COLOR = 1;
const HIGHLIGHT_OPTION_COLOR = 5;
const PAGE_SIZE = 200;
const WRITE_BATCH_SIZE = 200;

type Status = 'idle' | 'loading' | 'syncing' | 'error';

interface DuplicateRow {
  recordId: string;
  orderValue: string;
  cells: Record<string, string>;
}

interface ScanResult {
  total: number;
  duplicateRecordIds: Set<string>;
  duplicateOrderValues: Set<string>;
  rows: DuplicateRow[];
  updated: number;
  markerFieldName: string;
}

const ORDER_NAME_RE = /(订单|订单号|订单编号|单号|order|order[\s_-]*id|order[\s_-]*no)/i;
const READABLE_FIELD_TYPES = new Set<FieldType>([
  FieldType.Text,
  FieldType.Number,
  FieldType.SingleSelect,
  FieldType.MultiSelect,
  FieldType.DateTime,
  FieldType.Checkbox,
  FieldType.Phone,
  FieldType.Url,
  FieldType.Lookup,
  FieldType.Formula,
  FieldType.Barcode,
  FieldType.Currency,
  FieldType.AutoNumber,
  FieldType.Email,
]);

function normalizeOrderValue(value: IOpenCellValue): string {
  return stringifyCellValue(value).replace(/\s+/g, ' ').trim();
}

function stringifyCellValue(value: IOpenCellValue): string {
  if (value == null) return '';
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (item && typeof item === 'object') {
          if ('text' in item && typeof item.text === 'string') return item.text;
          if ('name' in item && typeof item.name === 'string') return item.name;
          if ('link' in item && typeof item.link === 'string') return item.link;
          if ('token' in item && typeof item.token === 'string') return item.token;
        }
        return String(item ?? '');
      })
      .filter(Boolean)
      .join(', ');
  }
  if (typeof value === 'object') {
    if ('text' in value && typeof value.text === 'string') return value.text;
    if ('name' in value && typeof value.name === 'string') return value.name;
    if ('timestamp' in value && typeof value.timestamp === 'number') {
      return new Date(value.timestamp).toLocaleString();
    }
    if ('value' in value && (typeof value.value === 'number' || typeof value.value === 'string')) {
      return String(value.value);
    }
    return JSON.stringify(value);
  }
  return String(value);
}

function pickDefaultOrderField(fields: IFieldMeta[]): string {
  const candidates = fields.filter(
    (field) => field.name !== MARK_FIELD_NAME && READABLE_FIELD_TYPES.has(field.type),
  );
  return candidates.find((field) => ORDER_NAME_RE.test(field.name))?.id ?? candidates[0]?.id ?? '';
}

function escapeCsvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

function downloadDuplicateRows(rows: DuplicateRow[]) {
  if (rows.length === 0) return;
  const fieldNames = Array.from(new Set(rows.flatMap((row) => Object.keys(row.cells))));
  const header = ['订单值', '记录ID', ...fieldNames];
  const csv = [
    header.map(escapeCsvCell).join(','),
    ...rows.map((row) =>
      [row.orderValue, row.recordId, ...fieldNames.map((name) => row.cells[name] ?? '')]
        .map(escapeCsvCell)
        .join(','),
    ),
  ].join('\r\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `重复订单明细-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function getAllRecords(table: ITable): Promise<IRecord[]> {
  const records: IRecord[] = [];
  let pageToken: number | undefined;

  do {
    const page = await table.getRecordsByPage({
      pageSize: PAGE_SIZE,
      pageToken,
    });
    records.push(...page.records);
    pageToken = page.hasMore ? page.pageToken : undefined;
  } while (pageToken !== undefined);

  return records;
}

async function ensureMarkerField(table: ITable, fields: IFieldMeta[]) {
  let markerMeta = fields.find((field) => field.name === MARK_FIELD_NAME);
  if (!markerMeta) {
    const fieldId = await table.addField({
      name: MARK_FIELD_NAME,
      type: FieldType.SingleSelect,
      property: {
        options: [
          { name: DUPLICATE_OPTION_NAME, color: DUPLICATE_OPTION_COLOR },
          { name: HIGHLIGHT_OPTION_NAME, color: HIGHLIGHT_OPTION_COLOR },
        ],
      },
    });
    markerMeta = await table.getFieldMetaById(fieldId);
  }

  if (markerMeta.type !== FieldType.SingleSelect) {
    throw new Error(`字段「${MARK_FIELD_NAME}」已存在，但不是单选字段，请改名或删除后重试。`);
  }

  const selectField = await table.getField(markerMeta.id);
  const options = await (selectField as unknown as {
    getOptions: () => Promise<Array<{ id: string; name: string; color: number }>>;
    addOption: (name: string, color?: number) => Promise<string>;
  }).getOptions();

  const selectFieldApi = selectField as unknown as {
    getOptions: () => Promise<Array<{ id: string; name: string; color: number }>>;
    addOption: (name: string, color?: number) => Promise<string>;
  };

  if (!options.some((item) => item.name === DUPLICATE_OPTION_NAME)) {
    await selectFieldApi.addOption(DUPLICATE_OPTION_NAME, DUPLICATE_OPTION_COLOR);
  }
  if (!options.some((item) => item.name === HIGHLIGHT_OPTION_NAME)) {
    await selectFieldApi.addOption(HIGHLIGHT_OPTION_NAME, HIGHLIGHT_OPTION_COLOR);
  }

  const nextOptions = await selectFieldApi.getOptions();
  const duplicateOption = nextOptions.find((item) => item.name === DUPLICATE_OPTION_NAME);
  const highlightOption = nextOptions.find((item) => item.name === HIGHLIGHT_OPTION_NAME);

  if (!duplicateOption) throw new Error(`无法创建「${DUPLICATE_OPTION_NAME}」标记选项。`);
  if (!highlightOption) throw new Error(`无法创建「${HIGHLIGHT_OPTION_NAME}」标记选项。`);
  return {
    fieldId: markerMeta.id,
    duplicateOption: { id: duplicateOption.id, text: duplicateOption.name },
    highlightOption: { id: highlightOption.id, text: highlightOption.name },
  };
}

async function writeMarkerChanges(
  table: ITable,
  markerFieldId: string,
  duplicateOption: IOpenSingleSelect,
  highlightOption: IOpenSingleSelect,
  records: IRecord[],
  orderFieldId: string,
  duplicateRecordIds: Set<string>,
  highlightedOrderValue: string | null,
) {
  const changes: IRecord[] = [];

  for (const record of records) {
    const shouldMark = duplicateRecordIds.has(record.recordId);
    const orderValue = normalizeOrderValue(record.fields[orderFieldId]);
    const targetOption = shouldMark && highlightedOrderValue && orderValue === highlightedOrderValue
      ? highlightOption
      : shouldMark
        ? duplicateOption
        : null;
    const current = record.fields[markerFieldId] as IOpenSingleSelect | null | undefined;
    const alreadyMarked = current?.text === targetOption?.text || current?.id === targetOption?.id;

    if (targetOption && !alreadyMarked) {
      changes.push({
        recordId: record.recordId,
        fields: { [markerFieldId]: targetOption },
      });
    }

    if (!targetOption && current) {
      changes.push({
        recordId: record.recordId,
        fields: { [markerFieldId]: null },
      });
    }
  }

  for (let index = 0; index < changes.length; index += WRITE_BATCH_SIZE) {
    await table.setRecords(changes.slice(index, index + WRITE_BATCH_SIZE));
  }

  return changes.length;
}

async function scanAndMark(
  table: ITable,
  orderFieldId: string,
  fields: IFieldMeta[],
  highlightedOrderValue: string | null,
): Promise<ScanResult> {
  const records = await getAllRecords(table);
  const { fieldId: markerFieldId, duplicateOption, highlightOption } = await ensureMarkerField(table, fields);
  const orderMap = new Map<string, string[]>();

  for (const record of records) {
    const orderValue = normalizeOrderValue(record.fields[orderFieldId]);
    if (!orderValue) continue;
    const recordIds = orderMap.get(orderValue) ?? [];
    recordIds.push(record.recordId);
    orderMap.set(orderValue, recordIds);
  }

  const duplicateRecordIds = new Set<string>();
  const duplicateOrderValues = new Set<string>();

  for (const [orderValue, recordIds] of orderMap.entries()) {
    if (recordIds.length < 2) continue;
    duplicateOrderValues.add(orderValue);
    recordIds.forEach((recordId) => duplicateRecordIds.add(recordId));
  }

  const displayFields = fields.filter((field) => field.id !== markerFieldId);
  const rows = records
    .filter((record) => duplicateRecordIds.has(record.recordId))
    .slice(0, 80)
    .map((record) => ({
      recordId: record.recordId,
      orderValue: normalizeOrderValue(record.fields[orderFieldId]),
      cells: Object.fromEntries(
        displayFields.map((field) => [field.name, stringifyCellValue(record.fields[field.id])]),
      ),
    }));

  const updated = await writeMarkerChanges(
    table,
    markerFieldId,
    duplicateOption,
    highlightOption,
    records,
    orderFieldId,
    duplicateRecordIds,
    highlightedOrderValue,
  );

  return {
    total: records.length,
    duplicateRecordIds,
    duplicateOrderValues,
    rows,
    updated,
    markerFieldName: MARK_FIELD_NAME,
  };
}

export default function App() {
  const [tables, setTables] = useState<ITableMeta[]>([]);
  const [fields, setFields] = useState<IFieldMeta[]>([]);
  const [tableId, setTableId] = useState('');
  const [viewId, setViewId] = useState('');
  const [orderFieldId, setOrderFieldId] = useState('');
  const [autoSync, setAutoSync] = useState(true);
  const [status, setStatus] = useState<Status>('idle');
  const [message, setMessage] = useState('请选择订单字段后开始检测。');
  const [result, setResult] = useState<ScanResult | null>(null);
  const [highlightedOrderValue, setHighlightedOrderValue] = useState<string | null>(null);
  const tableRef = useRef<ITable | null>(null);
  const tableIdRef = useRef('');
  const viewIdRef = useRef('');
  const debounceRef = useRef<number | undefined>();

  const orderFields = useMemo(
    () => fields.filter((field) => field.name !== MARK_FIELD_NAME && READABLE_FIELD_TYPES.has(field.type)),
    [fields],
  );

  const loadTable = useCallback(async (nextTableId: string) => {
    const table = await bitable.base.getTableById(nextTableId);
    tableRef.current = table;
    tableIdRef.current = nextTableId;
    const activeView = await table.getActiveView();
    const activeViewMeta = await activeView.getMeta();
    viewIdRef.current = activeViewMeta.id;
    setViewId(activeViewMeta.id);
    const nextFields = await table.getFieldMetaList();
    setFields(nextFields);
    setOrderFieldId((current) => {
      if (current && nextFields.some((field) => field.id === current)) return current;
      return pickDefaultOrderField(nextFields);
    });
  }, []);

  const openOrderCell = useCallback(
    async (recordId: string) => {
      if (!tableIdRef.current || !orderFieldId) return;
      try {
        const latestSelection = await bitable.base.getSelection();
        const latestViewId = latestSelection.viewId || viewIdRef.current || viewId;
        if (latestViewId) {
          await bitable.ui.showFieldValueEditor({
            tableId: tableIdRef.current,
            viewId: latestViewId,
            recordId,
            fieldId: orderFieldId,
          });
          return;
        }
        await bitable.ui.showRecordDetailDialog({
          tableId: tableIdRef.current,
          recordId,
          fieldIdList: [orderFieldId],
        });
      } catch (error) {
        await bitable.ui.showRecordDetailDialog({
          tableId: tableIdRef.current,
          recordId,
          fieldIdList: [orderFieldId],
        });
      }
    },
    [orderFieldId, viewId],
  );

  const highlightOrderGroup = useCallback(async (orderValue: string) => {
    if (!tableRef.current) return;
    setHighlightedOrderValue(orderValue);
    try {
      const nextFields = await tableRef.current.getFieldMetaList();
      setFields(nextFields);
      const nextResult = await scanAndMark(tableRef.current, orderFieldId, nextFields, orderValue);
      setResult(nextResult);
      await bitable.ui.showToast({
        toastType: ToastType.success,
        message: `已将订单「${orderValue}」对应记录写入高亮标记`,
      });
    } catch (error) {
      await bitable.ui.showToast({
        toastType: ToastType.error,
        message: error instanceof Error ? error.message : '写入高亮标记失败',
      });
    }
  }, [orderFieldId]);

  const exportDetails = useCallback(async () => {
    const rows = result?.rows ?? [];
    if (rows.length === 0) {
      await bitable.ui.showToast({
        toastType: ToastType.info,
        message: '当前没有可导出的重复明细',
      });
      return;
    }
    downloadDuplicateRows(rows);
    await bitable.ui.showToast({
      toastType: ToastType.success,
      message: `已导出 ${rows.length} 行重复明细`,
    });
  }, [result]);

  const runScan = useCallback(async () => {
    if (!tableRef.current || !orderFieldId) return;
    setStatus('syncing');
    setMessage('正在检测重复订单...');

    try {
      const nextFields = await tableRef.current.getFieldMetaList();
      setFields(nextFields);
      const nextResult = await scanAndMark(tableRef.current, orderFieldId, nextFields, highlightedOrderValue);
      setResult(nextResult);
      setStatus('idle');
      setMessage(
        nextResult.duplicateRecordIds.size
          ? `发现 ${nextResult.duplicateOrderValues.size} 个重复订单，涉及 ${nextResult.duplicateRecordIds.size} 行。`
          : '未发现重复订单，已有重复标记已清理。',
      );
      if (nextResult.updated > 0) {
        await bitable.ui.showToast({
          toastType: ToastType.success,
          message: `已更新 ${nextResult.updated} 行重复订单标记`,
        });
      }
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof Error ? error.message : '检测失败，请稍后重试。');
    }
  }, [highlightedOrderValue, orderFieldId]);

  const scheduleScan = useCallback(() => {
    if (!autoSync) return;
    window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      void runScan();
    }, 500);
  }, [autoSync, runScan]);

  useEffect(() => {
    let cleanupSelection: (() => void) | undefined;
    let cleanupTableAdd: (() => void) | undefined;
    let cleanupTableDelete: (() => void) | undefined;

    const init = async () => {
      setStatus('loading');
      try {
        const tableMetas = await bitable.base.getTableMetaList();
        setTables(tableMetas);
        const activeTable = await bitable.base.getActiveTable();
        const activeMeta = await activeTable.getMeta();
        const activeView = await activeTable.getActiveView();
        const activeViewMeta = await activeView.getMeta();
        tableRef.current = activeTable;
        tableIdRef.current = activeMeta.id;
        viewIdRef.current = activeViewMeta.id;
        setTableId(activeMeta.id);
        setViewId(activeViewMeta.id);
        const nextFields = await activeTable.getFieldMetaList();
        setFields(nextFields);
        setOrderFieldId(pickDefaultOrderField(nextFields));
        setStatus('idle');
        setMessage('已自动识别订单字段，可直接开始检测。');

        cleanupSelection = bitable.base.onSelectionChange((event) => {
          const nextTableId = event.data.tableId;
          if (event.data.viewId) {
            viewIdRef.current = event.data.viewId;
            setViewId(event.data.viewId);
          }
          if (nextTableId && nextTableId !== tableIdRef.current) {
            setTableId(nextTableId);
            void loadTable(nextTableId);
          }
        });
        cleanupTableAdd = bitable.base.onTableAdd(async () => {
          setTables(await bitable.base.getTableMetaList());
        });
        cleanupTableDelete = bitable.base.onTableDelete(async () => {
          setTables(await bitable.base.getTableMetaList());
        });
      } catch (error) {
        setStatus('error');
        setMessage(error instanceof Error ? error.message : '初始化失败，请在多维表格内运行此插件。');
      }
    };

    void init();

    return () => {
      cleanupSelection?.();
      cleanupTableAdd?.();
      cleanupTableDelete?.();
    };
  }, [loadTable]);

  useEffect(() => {
    if (!tableRef.current || !orderFieldId) return;
    const table = tableRef.current;
    const cleanupAdd = table.onRecordAdd(scheduleScan);
    const cleanupDelete = table.onRecordDelete(scheduleScan);
    const cleanupField = table.onFieldModify(async () => {
      const nextFields = await table.getFieldMetaList();
      setFields(nextFields);
      scheduleScan();
    });
    const cleanupModify = table.onRecordModify((event) => {
      if (event.data.fieldIds.includes(orderFieldId)) scheduleScan();
    });

    return () => {
      cleanupAdd();
      cleanupDelete();
      cleanupField();
      cleanupModify();
    };
  }, [orderFieldId, scheduleScan]);

  useEffect(() => {
    if (autoSync && orderFieldId) void runScan();
  }, [autoSync, orderFieldId, runScan]);

  const duplicateRows = result?.rows ?? [];

  return (
    <main className="app-shell">
      <header className="app-header">
        <h1>重复订单高亮</h1>
        <span className={autoSync ? 'status-pill live' : 'status-pill'}>{autoSync ? '实时' : '手动'}</span>
      </header>

      <section className="control-panel">
        <label className="field">
          <span>数据表</span>
          <select
            value={tableId}
            onChange={(event) => {
              const nextTableId = event.target.value;
              tableIdRef.current = nextTableId;
              setTableId(nextTableId);
              setHighlightedOrderValue(null);
              void loadTable(nextTableId);
            }}
          >
            {tables.map((table) => (
              <option key={table.id} value={table.id}>
                {table.name}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>订单字段</span>
          <select value={orderFieldId} onChange={(event) => setOrderFieldId(event.target.value)}>
            {orderFields.map((field) => (
              <option key={field.id} value={field.id}>
                {field.name}
              </option>
            ))}
          </select>
        </label>

        <div className="actions">
          <label className="switch">
            <input type="checkbox" checked={autoSync} onChange={(event) => setAutoSync(event.target.checked)} />
            <span>实时检测</span>
          </label>
          <button type="button" onClick={() => void runScan()} disabled={status === 'syncing' || !orderFieldId}>
            {status === 'syncing' ? '检测中' : '立即检测'}
          </button>
        </div>
      </section>

      <section className={`message ${status === 'error' ? 'error' : ''}`}>{message}</section>

      <section className="stats-grid">
        <div>
          <strong>{result?.total ?? 0}</strong>
          <span>总行数</span>
        </div>
        <div>
          <strong>{result?.duplicateOrderValues.size ?? 0}</strong>
          <span>重复订单</span>
        </div>
        <div>
          <strong>{result?.duplicateRecordIds.size ?? 0}</strong>
          <span>红色行</span>
        </div>
      </section>

      <section className="result-list">
        <div className="section-title">
          <h2>重复行预览</h2>
          <div className="section-actions">
            <span>{duplicateRows.length ? `显示 ${duplicateRows.length} 行` : '无重复'}</span>
            <button type="button" className="secondary compact-button" onClick={() => void exportDetails()}>
              导出明细
            </button>
          </div>
        </div>
        {duplicateRows.length === 0 ? (
          <div className="empty-state">当前没有需要标红的订单行。</div>
        ) : (
          <div className="rows">
            {duplicateRows.map((row) => (
              <article
                className={`duplicate-row ${row.orderValue === highlightedOrderValue ? 'selected-highlight' : ''}`}
                key={row.recordId}
              >
                <div className="row-title">
                  <span>{row.orderValue}</span>
                  <div className="row-tools">
                    <button
                      type="button"
                      className="icon-button"
                      title="定位到订单字段"
                      onClick={() => void openOrderCell(row.recordId)}
                    >
                      眼
                    </button>
                    <button
                      type="button"
                      className="icon-button fill-button"
                      title="高亮该订单对应的重复行"
                      onClick={() => void highlightOrderGroup(row.orderValue)}
                    >
                      色
                    </button>
                    <b>重复</b>
                  </div>
                </div>
                <dl>
                  {Object.entries(row.cells).map(([name, value]) => (
                    <div key={name}>
                      <dt>{name}</dt>
                      <dd>{value || '-'}</dd>
                    </div>
                  ))}
                </dl>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
