/* =========================================================
 * Interactive Portfolio Demos (Zero external dependencies)
 * ========================================================= */

// ---------------------------------------------------------
// DEMO 1: GAS Auto Aggregation & Alert Notification
// ---------------------------------------------------------
const GAS_PRESETS = {
  alert: [
    { id: 'ORD-101', name: 'ECデータ自動抽出ツール改修', category: '自動化開発', amount: 45000, stock: 8, due: '2026-12-10', status: '進行中' },
    { id: 'ORD-102', name: '在庫管理ラベル用紙 A4', category: '消耗品', amount: 12800, stock: 2, due: '2026-12-09', status: '進行中' },
    { id: 'ORD-103', name: 'WPスマホ表示崩れ修正', category: 'Web改修', amount: 18000, stock: 12, due: '2026-12-06', status: '対応中' },
    { id: 'ORD-104', name: '梱包用クッション封筒 100枚', category: '消耗品', amount: 6400, stock: 4, due: '2026-12-12', status: '完了' },
    { id: 'ORD-105', name: '月次集計スプレッドシート自動化', category: '自動化開発', amount: 35000, stock: 10, due: '2026-12-05', status: '未着手' },
  ],
  normal: [
    { id: 'ORD-201', name: 'GAS 請求書自動PDF化', category: '自動化開発', amount: 52000, stock: 15, due: '2026-12-15', status: '進行中' },
    { id: 'ORD-202', name: 'LPフォーム改修', category: 'Web改修', amount: 22000, stock: 10, due: '2026-12-14', status: '完了' },
    { id: 'ORD-203', name: 'CSVクレンジングバッチ', category: '自動化開発', amount: 28000, stock: 9, due: '2026-12-18', status: '進行中' },
    { id: 'ORD-204', name: 'サーマルロール紙 20巻', category: '消耗品', amount: 9600, stock: 14, due: '2026-12-20', status: '完了' },
  ],
  monthend: [
    { id: 'ORD-301', name: '基幹CSV連携スクリプト', category: '自動化開発', amount: 88000, stock: 10, due: '2026-12-07', status: '完了' },
    { id: 'ORD-302', name: 'コーポレートサイトCSS調整', category: 'Web改修', amount: 30000, stock: 10, due: '2026-12-07', status: '完了' },
    { id: 'ORD-303', name: '発送資材セット（大）', category: '消耗品', amount: 19500, stock: 3, due: '2026-12-10', status: '進行中' },
    { id: 'ORD-304', name: '商品リスト自動収集＆整形', category: 'データ収集', amount: 42000, stock: 10, due: '2026-12-06', status: '確認待ち' },
    { id: 'ORD-305', name: '定時メール通知システム', category: '自動化開発', amount: 38000, stock: 10, due: '2026-12-08', status: '完了' },
  ],
};

let gasRows = structuredClone(GAS_PRESETS.alert);
let gasChannel = 'slack';
const GAS_REF_DATE = '2026-12-08';

function renderGasTable() {
  const tbody = document.getElementById('gas-tbody');
  const threshold = Number(document.getElementById('gas-threshold').value) || 5;
  tbody.innerHTML = '';

  gasRows.forEach((row, idx) => {
    const isLowStock = row.stock <= threshold;
    const isOverdue = row.due < GAS_REF_DATE && row.status !== '完了';
    const tr = document.createElement('tr');
    if (isLowStock || isOverdue) tr.className = 'row-alert';

    tr.innerHTML = `
      <td><strong>${row.id}</strong></td>
      <td><input type="text" value="${escapeHtml(row.name)}" data-idx="${idx}" data-field="name"></td>
      <td>
        <select data-idx="${idx}" data-field="category">
          ${['自動化開発', 'Web改修', 'データ収集', '消耗品'].map(c => `<option value="${c}" ${row.category === c ? 'selected' : ''}>${c}</option>`).join('')}
        </select>
      </td>
      <td><input type="number" value="${row.amount}" step="1000" data-idx="${idx}" data-field="amount"></td>
      <td><input type="number" value="${row.stock}" min="0" data-idx="${idx}" data-field="stock"></td>
      <td><input type="text" value="${row.due}" data-idx="${idx}" data-field="due"></td>
      <td>
        <select data-idx="${idx}" data-field="status">
          ${['未着手', '進行中', '対応中', '確認待ち', '完了'].map(s => `<option value="${s}" ${row.status === s ? 'selected' : ''}>${s}</option>`).join('')}
        </select>
      </td>
      <td>
        ${isOverdue ? '<span class="badge badge-err">納期超過</span> ' : ''}
        ${isLowStock ? '<span class="badge badge-warn">在庫不足</span>' : ''}
        ${!isOverdue && !isLowStock ? '<span class="badge badge-ok">正常</span>' : ''}
      </td>
    `;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll('input, select').forEach((el) => {
    el.addEventListener('change', (e) => {
      const i = Number(e.target.dataset.idx);
      const field = e.target.dataset.field;
      gasRows[i][field] = (field === 'amount' || field === 'stock') ? (Number(e.target.value) || 0) : e.target.value;
      runGasAggregation();
    });
  });
}

function runGasAggregation() {
  const threshold = Number(document.getElementById('gas-threshold').value) || 5;
  renderGasTable();

  let totalAmount = 0;
  const byCategory = {};
  const stockAlerts = [];
  const overdueAlerts = [];

  gasRows.forEach((row) => {
    totalAmount += Number(row.amount) || 0;
    byCategory[row.category] = (byCategory[row.category] || 0) + (Number(row.amount) || 0);
    if (row.stock <= threshold) stockAlerts.push(row);
    if (row.due < GAS_REF_DATE && row.status !== '完了') overdueAlerts.push(row);
  });

  document.getElementById('kpi-count').textContent = `${gasRows.length} 件`;
  document.getElementById('kpi-amount').textContent = `¥${totalAmount.toLocaleString('ja-JP')}`;
  document.getElementById('kpi-stock').textContent = `${stockAlerts.length} 件`;
  document.getElementById('kpi-overdue').textContent = `${overdueAlerts.length} 件`;

  const stockBox = document.getElementById('kpi-stock-box');
  stockBox.className = `kpi-box ${stockAlerts.length > 0 ? 'warning' : 'success'}`;
  const overdueBox = document.getElementById('kpi-overdue-box');
  overdueBox.className = `kpi-box ${overdueAlerts.length > 0 ? 'danger' : 'success'}`;

  // Category bars
  const barWrap = document.getElementById('gas-bars');
  barWrap.innerHTML = '';
  const maxVal = Math.max(1, ...Object.values(byCategory));
  Object.entries(byCategory)
    .sort((a, b) => b[1] - a[1])
    .forEach(([cat, val]) => {
      const pct = Math.round((val / maxVal) * 100);
      const div = document.createElement('div');
      div.className = 'bar-row';
      div.innerHTML = `
        <div class="bar-meta"><span>${escapeHtml(cat)}</span><span>¥${val.toLocaleString('ja-JP')}</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
      `;
      barWrap.appendChild(div);
    });

  // Notification Message
  const lines = [
    `【日次自動集計レポート】${GAS_REF_DATE}`,
    `・対象件数: ${gasRows.length} 件`,
    `・売上合計: ¥${totalAmount.toLocaleString('ja-JP')}`,
    '',
    '■ カテゴリ別集計',
    ...Object.entries(byCategory).map(([c, v]) => `  - ${c}: ¥${v.toLocaleString('ja-JP')}`),
  ];

  if (stockAlerts.length) {
    lines.push('', `⚠ 在庫不足アラート（${threshold}個以下）`);
    stockAlerts.forEach((r) => lines.push(`  - [${r.id}] ${r.name}（残 ${r.stock}）`));
  }
  if (overdueAlerts.length) {
    lines.push('', '🚨 納期超過アラート');
    overdueAlerts.forEach((r) => lines.push(`  - [${r.id}] ${r.name}（期日: ${r.due} / ${r.status}）`));
  }
  if (!stockAlerts.length && !overdueAlerts.length) {
    lines.push('', '✅ 本日のアラートはありません。');
  }

  const msg = lines.join('\n');
  const preview = document.getElementById('gas-preview');
  if (gasChannel === 'slack') {
    preview.className = 'slack-box';
    preview.textContent = `#daily-report  [BOT] 自動集計レポート 08:30\n----------------------------------------\n${msg}`;
  } else {
    preview.className = 'mail-box';
    preview.textContent = `To: ops-team@example.com\nSubject: 【自動集計】日次レポート（${GAS_REF_DATE}）\n----------------------------------------\n担当者各位\n\n本日の自動集計結果をお送りします。\n\n${msg}\n\n※このメールは Google Apps Script により自動送信されています。`;
  }

  const nowStr = new Date().toLocaleTimeString('ja-JP', { hour12: false });
  document.getElementById('gas-log').textContent =
    `[${nowStr}] runDailyReport() 完了 | 集計 ${gasRows.length}件 | アラート ${stockAlerts.length + overdueAlerts.length}件 | 通知先: ${gasChannel === 'slack' ? 'Slack Webhook' : 'Gmail (MailApp)'}`;
}

// ---------------------------------------------------------
// DEMO 2: Web Scraping & CSV Cleansing Pipeline
// ---------------------------------------------------------
const SCRAPE_PRESETS = {
  ec: `<div class="product-list">
  <article class="product-card" data-sku=" A-001 ">
    <h3 class="title">　軽量　アルミＰＣスタンド　（折りたたみ式）</h3>
    <span class="cat">PC周辺機器</span>
    <span class="price">￥３，９８０（税込）</span>
    <span class="stock">在庫あり</span>
    <p class="note">　翌営業日出荷　</p>
  </article>
  <article class="product-card" data-sku="A-001">
    <h3 class="title">軽量 アルミPCスタンド (折りたたみ式)</h3>
    <span class="cat">PC周辺機器</span>
    <span class="price">3,980円</span>
    <span class="stock">○ 在庫あり</span>
    <p class="note">翌営業日出荷（重複レコード）</p>
  </article>
  <article class="product-card" data-sku="B-014">
    <h3 class="title">USB-C ７ポート
      マルチハブ</h3>
    <span class="cat">ケーブル・ハブ</span>
    <span class="price">¥5,480</span>
    <span class="stock">残りわずか（△）</span>
    <p class="note">PD 100W対応</p>
  </article>
  <article class="product-card" data-sku="C-209">
    <h3 class="title">静音 ワイヤレスマウス　Ｍサイズ</h3>
    <span class="cat">入力デバイス</span>
    <span class="price">２，４００円</span>
    <span class="stock">売切</span>
    <p class="note">次回入荷未定</p>
  </article>
  <article class="product-card" data-sku="D-305">
    <h3 class="title">デスクマット　撥水タイプ　８０×４０cm</h3>
    <span class="cat">デスク用品</span>
    <span class="price">￥１，８５０</span>
    <span class="stock">在庫あり</span>
    <p class="note">　ブラック / グレー　</p>
  </article>
</div>`,
  shop: `<div class="product-list">
  <article class="product-card" data-sku="SHOP-01">
    <h3 class="title">　青葉ロースタリー　本店</h3>
    <span class="cat">カフェ・喫茶</span>
    <span class="price">平均単価：￥１，２００</span>
    <span class="stock">営業中</span>
    <p class="note">　Wi-Fiあり / 電源席１２席　</p>
  </article>
  <article class="product-card" data-sku="SHOP-02">
    <h3 class="title">ひかりワークスペース　駅前店</h3>
    <span class="cat">コワーキング</span>
    <span class="price">ドロップイン １，５００円</span>
    <span class="stock">残席わずか</span>
    <p class="note">個室ブースあり</p>
  </article>
  <article class="product-card" data-sku="SHOP-02">
    <h3 class="title">ひかりワークスペース 駅前店</h3>
    <span class="cat">コワーキング</span>
    <span class="price">1,500円</span>
    <span class="stock">残席わずか</span>
    <p class="note">重複掲載分</p>
  </article>
  <article class="product-card" data-sku="SHOP-03">
    <h3 class="title">緑ヶ丘ベイク＆コーヒー</h3>
    <span class="cat">ベーカリー</span>
    <span class="price">￥９５０</span>
    <span class="stock">欠品（本日終了）</span>
    <p class="note">テイクアウト専門</p>
  </article>
</div>`
};

let lastCleanedRows = [];

function normalizeText(str, enableNorm) {
  if (!str) return '';
  if (!enableNorm) return str.trim();
  return str.normalize('NFKC').replace(/\s+/g, ' ').trim();
}

function normalizePrice(str, enablePrice) {
  if (!enablePrice) return str.trim();
  const digits = str.normalize('NFKC').replace(/[^0-9]/g, '');
  return digits ? Number(digits) : '';
}

function normalizeStock(str, enableNorm) {
  const t = enableNorm ? str.normalize('NFKC').replace(/\s+/g, ' ').trim() : str.trim();
  if (!enableNorm) return t;
  if (/売切|売り切れ|在庫なし|欠品|×/.test(t)) return '在庫なし';
  if (/残|わずか|△/.test(t)) return '残りわずか';
  return '在庫あり';
}

function runScrapingPipeline() {
  const html = document.getElementById('scrape-html').value;
  const optDedup = document.getElementById('opt-dedup').checked;
  const optPrice = document.getElementById('opt-price').checked;
  const optNorm = document.getElementById('opt-norm').checked;
  const optInStock = document.getElementById('opt-instock').checked;

  const t0 = performance.now();
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const cards = Array.from(doc.querySelectorAll('.product-card'));

  const seen = new Set();
  const results = [];
  let dupRemoved = 0;
  let fixedCells = 0;

  cards.forEach((card) => {
    const rawSku = card.getAttribute('data-sku') || '';
    const rawTitle = card.querySelector('.title')?.textContent || '';
    const rawCat = card.querySelector('.cat')?.textContent || '';
    const rawPrice = card.querySelector('.price')?.textContent || '';
    const rawStock = card.querySelector('.stock')?.textContent || '';
    const rawNote = card.querySelector('.note')?.textContent || '';

    const sku = normalizeText(rawSku, optNorm) || 'N/A';
    const title = normalizeText(rawTitle, optNorm);
    const category = normalizeText(rawCat, optNorm) || '未分類';
    const price = normalizePrice(rawPrice, optPrice);
    const stock = normalizeStock(rawStock, optNorm);
    const note = normalizeText(rawNote, optNorm);

    if (sku !== rawSku) fixedCells++;
    if (title !== rawTitle) fixedCells++;
    if (String(price) !== rawPrice.trim()) fixedCells++;
    if (stock !== rawStock.trim()) fixedCells++;
    if (note !== rawNote) fixedCells++;

    if (!title) return;
    if (optInStock && stock === '在庫なし') return;

    const key = `${sku}::${price}`;
    if (optDedup && seen.has(key)) {
      dupRemoved++;
      return;
    }
    seen.add(key);

    results.push({ sku, title, category, price, stock, note });
  });

  const elapsed = (performance.now() - t0).toFixed(1);
  lastCleanedRows = results;

  document.getElementById('sc-raw-count').textContent = `${cards.length} 件`;
  document.getElementById('sc-clean-count').textContent = `${results.length} 件`;
  document.getElementById('sc-dup-count').textContent = `${dupRemoved} 件削除`;
  document.getElementById('sc-fix-count').textContent = `${fixedCells} セル`;

  const tbody = document.getElementById('scrape-tbody');
  tbody.innerHTML = results.map((r) => `
    <tr>
      <td><code>${escapeHtml(r.sku)}</code></td>
      <td><strong>${escapeHtml(r.title)}</strong></td>
      <td>${escapeHtml(r.category)}</td>
      <td>${typeof r.price === 'number' ? `¥${r.price.toLocaleString('ja-JP')}` : escapeHtml(String(r.price))}</td>
      <td><span class="badge ${r.stock === '在庫なし' ? 'badge-err' : r.stock === '残りわずか' ? 'badge-warn' : 'badge-ok'}">${escapeHtml(r.stock)}</span></td>
      <td>${escapeHtml(r.note)}</td>
    </tr>
  `).join('');

  document.getElementById('scrape-log').textContent =
    `パース完了 (${elapsed} ms) | 入力 ${cards.length}件 → 出力 ${results.length}件 | 重複除去 ${dupRemoved}件 | クレンジング補正 ${fixedCells}セル`;
}

function downloadCleanedCsv() {
  if (!lastCleanedRows.length) return;
  const withBom = document.getElementById('opt-bom').checked;
  const header = ['sku', 'title', 'category', 'price_jpy', 'stock_status', 'note'];
  const csvEscape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [
    header.join(','),
    ...lastCleanedRows.map((r) => [r.sku, r.title, r.category, r.price, r.stock, r.note].map(csvEscape).join(',')),
  ];
  const content = (withBom ? '\uFEFF' : '') + lines.join('\r\n');
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'cleaned_export_sample.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// ---------------------------------------------------------
// DEMO 3: Responsive LP / WordPress Fix Before & After
// ---------------------------------------------------------
function buildMockLpMarkup(mode) {
  return `
    <div class="mock-lp ${mode === 'before' ? 'is-before' : 'is-after'}">
      <div class="mlp-header">
        <strong>AOBA ROASTERS & WORK</strong>
        <div class="mlp-nav">
          <span>特徴</span><span>料金プラン</span><span>アクセス</span><span>お問い合わせ</span>
        </div>
      </div>
      <div class="mlp-hero">
        <h3>集中できる焙煎カフェ＆個室ワークスペース</h3>
        <p>高速Wi-Fi・全席電源完備。ドロップイン1時間から気軽にご利用いただけます。</p>
        <a href="#demo-lp" class="mlp-cta" onclick="return false;">無料見学・初回体験を予約する</a>
      </div>
      <div class="mlp-cards">
        <div class="mlp-card">
          <strong>全席電源＆高速Wi-Fi</strong>
          オンライン会議も途切れない法人向け回線を完備しています。
        </div>
        <div class="mlp-card">
          <strong>自家焙煎コーヒー</strong>
          ご利用中は本日のドリップコーヒーを1杯無料でご提供します。
        </div>
        <div class="mlp-card">
          <strong>駅徒歩3分の好立地</strong>
          移動の合間の30分作業から終日利用まで柔軟に対応します。
        </div>
      </div>
      <div class="mlp-table-wrap">
        <table>
          <thead><tr><th>プラン</th><th>利用時間</th><th>料金（税込）</th><th>特典</th></tr></thead>
          <tbody>
            <tr><td>ドロップイン</td><td>1時間〜</td><td>¥660 / 時</td><td>コーヒー1杯</td></tr>
            <tr><td>1日パック</td><td>9:00〜21:00</td><td>¥1,980 / 日</td><td>フリードリンク</td></tr>
            <tr><td>月額会員</td><td>全日利用可</td><td>¥14,800 / 月</td><td>会議室2時間無料</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderLpDemo() {
  const mode = document.getElementById('lp-mode').value;
  const width = document.getElementById('lp-width').value;
  const stage = document.getElementById('lp-stage');

  if (mode === 'compare') {
    const w = width === '100%' ? '375px' : width;
    stage.innerHTML = `
      <div class="lp-frame-shell" style="width:${w};">
        <div class="lp-frame-bar"><span>Before（崩れ発生中 / ${w}）</span><span class="tag-before">横はみ出し・潰れ</span></div>
        <div class="lp-viewport">${buildMockLpMarkup('before')}</div>
      </div>
      <div class="lp-frame-shell" style="width:${w};">
        <div class="lp-frame-bar"><span>After（追加CSS適用後 / ${w}）</span><span class="tag-after">レスポンシブ最適</span></div>
        <div class="lp-viewport">${buildMockLpMarkup('after')}</div>
      </div>
    `;
  } else {
    const isBefore = mode === 'before';
    stage.innerHTML = `
      <div class="lp-frame-shell" style="width:${width};">
        <div class="lp-frame-bar">
          <span>${isBefore ? 'Before（崩れ再現）' : 'After（修正後）'} — ビューポート幅: ${width}</span>
          <span class="${isBefore ? 'tag-before' : 'tag-after'}">${isBefore ? '要修正' : '修正完了'}</span>
        </div>
        <div class="lp-viewport">${buildMockLpMarkup(mode)}</div>
      </div>
    `;
  }
}

// ---------------------------------------------------------
// Helpers & Event Wiring
// ---------------------------------------------------------
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function loadSampleCode(elId, path) {
  try {
    const res = await fetch(path);
    if (res.ok) document.getElementById(elId).textContent = await res.text();
  } catch (_) {
    // file:// preview fallback keeps embedded snippet
  }
}

document.addEventListener('DOMContentLoaded', () => {
  // Demo 1
  document.getElementById('gas-preset').addEventListener('change', (e) => {
    gasRows = structuredClone(GAS_PRESETS[e.target.value]);
    runGasAggregation();
  });
  document.getElementById('gas-threshold').addEventListener('change', runGasAggregation);
  document.getElementById('btn-gas-run').addEventListener('click', runGasAggregation);
  document.getElementById('btn-gas-add').addEventListener('click', () => {
    const nextNum = 100 + gasRows.length + 1;
    gasRows.push({
      id: `ORD-${nextNum}`,
      name: '新規サンプル案件',
      category: '自動化開発',
      amount: 15000,
      stock: 3,
      due: '2026-12-07',
      status: '未着手',
    });
    runGasAggregation();
  });
  document.querySelectorAll('[data-gas-channel]').forEach((btn) => {
    btn.addEventListener('click', () => {
      gasChannel = btn.dataset.gasChannel;
      document.querySelectorAll('[data-gas-channel]').forEach((b) => b.classList.toggle('active', b === btn));
      runGasAggregation();
    });
  });

  // Demo 2
  const scrapeInput = document.getElementById('scrape-html');
  scrapeInput.value = SCRAPE_PRESETS.ec;
  document.getElementById('scrape-preset').addEventListener('change', (e) => {
    scrapeInput.value = SCRAPE_PRESETS[e.target.value];
    runScrapingPipeline();
  });
  document.getElementById('btn-scrape-run').addEventListener('click', runScrapingPipeline);
  document.getElementById('btn-csv-dl').addEventListener('click', downloadCleanedCsv);
  document.querySelectorAll('.scrape-opt').forEach((cb) => cb.addEventListener('change', runScrapingPipeline));

  // Demo 3
  document.getElementById('lp-mode').addEventListener('change', renderLpDemo);
  document.getElementById('lp-width').addEventListener('change', renderLpDemo);

  // Demo 4 (Mobile LP preview width switcher)
  const mlpWidth = document.getElementById('mlp-width');
  const mlpShell = document.getElementById('mlp-shell');
  const mlpBarLabel = document.getElementById('mlp-bar-label');
  if (mlpWidth && mlpShell) {
    mlpWidth.addEventListener('change', (e) => {
      const w = e.target.value;
      mlpShell.style.width = w;
      if (mlpBarLabel) mlpBarLabel.textContent = `実物ライブプレビュー（幅 ${w}）`;
    });
  }

  // Lightbox for screenshots
  const modal = document.getElementById('img-modal');
  const modalImg = document.getElementById('modal-img');
  document.querySelectorAll('.zoomable-shot').forEach((img) => {
    img.addEventListener('click', () => {
      modalImg.src = img.src;
      modal.classList.add('open');
    });
  });
  modal.addEventListener('click', () => modal.classList.remove('open'));

  // Load sample code files (when served over HTTP/GitHub Pages)
  loadSampleCode('code-gas', './samples/gas_auto_report.gs');
  loadSampleCode('code-scrape', './samples/scraper_csv_cleaner.py');
  loadSampleCode('code-lp', './samples/wp_responsive_fix.css');

  // Initial execution
  runGasAggregation();
  runScrapingPipeline();
  renderLpDemo();

  // Clean screenshot framing mode (?shot=demo-gas | demo-scrape | demo-lp)
  const shotTarget = new URLSearchParams(window.location.search).get('shot');
  if (shotTarget) {
    document.querySelectorAll('.site-header, .hero, .site-footer, .demo-section, .details-grid, .code-details').forEach((el) => {
      el.style.display = 'none';
    });
    const sec = document.getElementById(shotTarget);
    if (sec) {
      sec.style.display = 'block';
      sec.style.padding = '16px 0';
      sec.querySelectorAll('.details-grid, .code-details').forEach((el) => { el.style.display = 'none'; });
    }
  }
});
