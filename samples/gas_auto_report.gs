/**
 * GAS 自動集計＆アラート通知スクリプト（サンプル）
 * --------------------------------------------------
 * 用途:
 *   Googleスプレッドシートの売上・在庫・納期データを毎朝自動集計し、
 *   在庫不足・納期超過を検知したうえで Slack / メールへ定時報告する。
 *
 * 設定方法:
 *   1. スプレッドシートの「拡張機能 > Apps Script」に貼り付け
 *   2. スクリプトプロパティに SLACK_WEBHOOK_URL / REPORT_EMAIL を登録
 *   3. トリガーで runDailyReport を「時間主導型（毎日 8:00〜9:00）」に設定
 */

const CONFIG = {
  SOURCE_SHEET_NAME: '案件・在庫データ',
  SUMMARY_SHEET_NAME: '日次集計ログ',
  STOCK_ALERT_THRESHOLD: 5,
};

/**
 * 毎日定時実行するメイン関数
 */
function runDailyReport() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(CONFIG.SOURCE_SHEET_NAME);
  if (!sheet) {
    throw new Error(`シート「${CONFIG.SOURCE_SHEET_NAME}」が見つかりません。`);
  }

  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return;

  const rows = values.slice(1).filter((row) => row[0] !== '');
  const today = stripTime_(new Date());

  const summary = {
    dateStr: Utilities.formatDate(today, 'Asia/Tokyo', 'yyyy-MM-dd'),
    totalAmount: 0,
    totalCount: rows.length,
    byCategory: {},
    stockAlerts: [],
    overdueAlerts: [],
  };

  rows.forEach((row) => {
    const [id, name, category, amountRaw, stockRaw, dueDateRaw, status] = row;
    const amount = Number(amountRaw) || 0;
    const stock = Number(stockRaw);
    const dueDate = dueDateRaw ? stripTime_(new Date(dueDateRaw)) : null;

    summary.totalAmount += amount;
    summary.byCategory[category] = (summary.byCategory[category] || 0) + amount;

    if (!Number.isNaN(stock) && stock <= CONFIG.STOCK_ALERT_THRESHOLD) {
      summary.stockAlerts.push({ id, name, stock });
    }
    if (dueDate && dueDate < today && status !== '完了') {
      summary.overdueAlerts.push({
        id,
        name,
        due: Utilities.formatDate(dueDate, 'Asia/Tokyo', 'yyyy-MM-dd'),
        status,
      });
    }
  });

  writeSummaryLog_(ss, summary);

  const message = buildReportMessage_(summary);
  sendSlackNotification_(message);
  sendEmailReport_(summary.dateStr, message);
}

/**
 * 日次集計ログシートへ1行追記
 */
function writeSummaryLog_(ss, summary) {
  let logSheet = ss.getSheetByName(CONFIG.SUMMARY_SHEET_NAME);
  if (!logSheet) {
    logSheet = ss.insertSheet(CONFIG.SUMMARY_SHEET_NAME);
    logSheet.appendRow(['集計日', '総件数', '売上合計', '在庫アラート件数', '納期超過件数', '実行時刻']);
  }
  logSheet.appendRow([
    summary.dateStr,
    summary.totalCount,
    summary.totalAmount,
    summary.stockAlerts.length,
    summary.overdueAlerts.length,
    Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy-MM-dd HH:mm:ss'),
  ]);
}

/**
 * 通知用レポート本文を生成
 */
function buildReportMessage_(summary) {
  const lines = [
    `【日次自動集計レポート】${summary.dateStr}`,
    `・対象件数: ${summary.totalCount} 件`,
    `・売上合計: ¥${summary.totalAmount.toLocaleString('ja-JP')}`,
    '',
    '■ カテゴリ別集計',
  ];

  Object.keys(summary.byCategory).forEach((cat) => {
    lines.push(`  - ${cat}: ¥${summary.byCategory[cat].toLocaleString('ja-JP')}`);
  });

  if (summary.stockAlerts.length > 0) {
    lines.push('', `⚠ 在庫不足アラート（${CONFIG.STOCK_ALERT_THRESHOLD}個以下）`);
    summary.stockAlerts.forEach((item) => {
      lines.push(`  - [${item.id}] ${item.name}（残 ${item.stock}）`);
    });
  }

  if (summary.overdueAlerts.length > 0) {
    lines.push('', '🚨 納期超過アラート');
    summary.overdueAlerts.forEach((item) => {
      lines.push(`  - [${item.id}] ${item.name}（期日: ${item.due} / 状態: ${item.status}）`);
    });
  }

  if (summary.stockAlerts.length === 0 && summary.overdueAlerts.length === 0) {
    lines.push('', '✅ 本日のアラートはありません。');
  }

  return lines.join('\n');
}

/**
 * Slack Incoming Webhook へ通知（URLはスクリプトプロパティ管理）
 */
function sendSlackNotification_(text) {
  const webhookUrl = PropertiesService.getScriptProperties().getProperty('SLACK_WEBHOOK_URL');
  if (!webhookUrl) return;

  UrlFetchApp.fetch(webhookUrl, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ text }),
    muteHttpExceptions: true,
  });
}

/**
 * メール通知（宛先はスクリプトプロパティ管理）
 */
function sendEmailReport_(dateStr, body) {
  const to = PropertiesService.getScriptProperties().getProperty('REPORT_EMAIL');
  if (!to) return;

  MailApp.sendEmail({
    to,
    subject: `【自動集計】日次レポート（${dateStr}）`,
    body,
  });
}

function stripTime_(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}
