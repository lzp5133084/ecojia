/* ============================================================
 * 保险续保跟进台账 · 网页原型  应用逻辑层
 * 纯原生 JS：无框架、无构建工具、无外部 CDN / 网络请求
 * ============================================================ */
(function () {
  'use strict';

  /* ---------------- 状态 ---------------- */
  var store = loadStore();
  var currentView = 'home';
  var currentRecordTab = RECORD_ENTITY_ORDER[0];
  var editingEntity = null;   // 当前弹窗所属实体 key
  var editingIndex = -1;      // 正在编辑的记录下标，-1 表示新增
  var lastBusinessView = 'policies'; // 进入设置页前的业务视图，供 CSV 导出判断来源

  var $ = function (sel) { return document.querySelector(sel); };
  var $$ = function (sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); };

  /* ---------------- 工具函数 ---------------- */
  function todayStr() {
    var d = new Date();
    return toDateStr(d);
  }
  function toDateStr(d) {
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }
  function parseDate(s) {
    if (!s) return null;
    var parts = String(s).split('-');
    if (parts.length !== 3) return null;
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (isNaN(d.getTime())) return null;
    return d;
  }
  // 仅按日期计算相差天数：b - a（天）
  function diffDays(dateStr) {
    var d = parseDate(dateStr);
    if (!d) return null;
    var t = new Date(); t.setHours(0, 0, 0, 0);
    var that = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    return Math.round((that.getTime() - t.getTime()) / 86400000);
  }
  function priorityOf(days) {
    if (days === null || days === undefined) return { key: 'watch', label: '未填到期日', cls: 'watch' };
    if (days < 0) return { key: 'overdue', label: '已逾期', cls: 'overdue' };
    if (days <= 30) return { key: 'urgent', label: '紧急（≤30天）', cls: 'urgent' };
    if (days <= 60) return { key: 'focus', label: '重点（31–60天）', cls: 'focus' };
    if (days <= 90) return { key: 'remind', label: '提醒（61–90天）', cls: 'remind' };
    return { key: 'watch', label: '观察（>90天）', cls: 'watch' };
  }
  function esc(s) {
    if (s === null || s === undefined) return '';
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(msg, type) {
    var box = $('#toastBox');
    var t = document.createElement('div');
    t.className = 'toast' + (type === 'error' ? ' error' : '');
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(function () { t.remove(); }, 2600);
  }
  function getFields(entityKey) { return ENTITIES[entityKey].fields; }

  /* ---------------- 本地数据读写 ---------------- */
  function persist() { saveStore(store); }

  function upsertRecord(entityKey, record, index) {
    if (index >= 0) { store[entityKey][index] = record; }
    else { store[entityKey].push(record); }
    persist();
  }
  function deleteRecord(entityKey, index) {
    store[entityKey].splice(index, 1);
    persist();
  }

  /* ---------------- 通用卡片渲染 ---------------- */
  function recordTitle(entityKey, r) {
    var f = r['客户姓名'] || r['险种/产品'] || r['涉及险种'] || r['意向险种'] || r['候选标题1'] || r['记录日期'] || ENTITIES[entityKey].label;
    return f || '未命名记录';
  }
  function recordSubtitle(entityKey, r) {
    var parts = [];
    if (r['联系方式']) parts.push(r['联系方式']);
    if (r['客户类别']) parts.push(r['客户类别']);
    if (r['状态']) parts.push(r['状态']);
    if (r['办理进度']) parts.push(r['办理进度']);
    if (r['审核状态']) parts.push(r['审核状态']);
    if (r['阶段']) parts.push(r['阶段']);
    if (r['素材状态']) parts.push(r['素材状态']);
    if (r['回访类型']) parts.push(r['回访类型']);
    return parts.join(' · ');
  }

  var LIST_FIELDS = {
    policies: ['险种/产品', '满期/续保日期', '跟进状态', '下次跟进日期'],
    inquiries: ['咨询主题', '客户诉求', '状态', '下次跟进日期'],
    preservations: ['保全类型', '办理进度', '完成日期', '回执或凭证编号'],
    claims: ['涉及险种', '审核状态', '赔付或到账日期'],
    profiles: ['客户来源', '标签', '重要日期'],
    leads: ['意向险种', '阶段', '下次跟进日期'],
    visits: ['回访类型', '反馈', '下次跟进日期'],
    materials: ['场景标签', '冷门点/卡点/反常识点', '素材状态', '候选标题1']
  };

  function renderCard(entityKey, r, index, extraBadgeHtml) {
    var fields = getFields(entityKey);
    var listKeys = LIST_FIELDS[entityKey];
    var visible = fields.filter(function (f) {
      return r[f.key] && String(r[f.key]).trim() !== '' && (!listKeys || listKeys.indexOf(f.key) >= 0);
    });
    var fieldsHtml = visible.map(function (f) {
      return '<div class="card-field"><span class="k">' + esc(f.label) + '：</span><span class="v">' + esc(r[f.key]) + '</span></div>';
    }).join('');

    var badgeHtml = '';
    if (entityKey === 'policies') {
      var days = diffDays(r['满期/续保日期']);
      var p = priorityOf(days);
      badgeHtml = '<span class="badge ' + p.cls + '">' + esc(p.label) + (days !== null ? ' · 剩 ' + days + ' 天' : '') + '</span>';
      if (r['下次跟进日期']) {
        var fd = diffDays(r['下次跟进日期']);
        if (fd !== null && fd <= 0) badgeHtml += ' <span class="badge today">今日/逾期待跟进</span>';
      }
    }
    if (extraBadgeHtml) badgeHtml += extraBadgeHtml;

    return '' +
      '<div class="card">' +
        '<div class="card-top">' +
          '<div><div class="card-title">' + esc(recordTitle(entityKey, r)) + '</div>' +
          '<div class="card-sub">' + esc(recordSubtitle(entityKey, r)) + '</div></div>' +
          badgeHtml +
        '</div>' +
        (fieldsHtml ? '<div class="card-fields">' + fieldsHtml + '</div>' : '') +
        '<div class="card-actions">' +
          '<button class="small-btn edit" data-action="edit" data-entity="' + entityKey + '" data-index="' + index + '" type="button">编辑</button>' +
          '<button class="small-btn del" data-action="del" data-entity="' + entityKey + '" data-index="' + index + '" type="button">删除</button>' +
        '</div>' +
      '</div>';
  }

  function emptyHtml(msg) {
    return '<div class="empty-state">' + esc(msg || '暂无记录，点击右下角 ＋ 新增') + '</div>';
  }

  /* ================= 首页待办 ================= */
  function policyDays(r) { return diffDays(r['满期/续保日期']); }

  function sortPoliciesForHome(list) {
    return list.slice().sort(function (a, b) {
      var fa = a['下次跟进日期'], fb = b['下次跟进日期'];
      if (fa && fb) { if (fa !== fb) return fa < fb ? -1 : 1; }
      else if (fa) return -1;
      else if (fb) return 1;
      var da = policyDays(a), db = policyDays(b);
      if (da === null) return 1;
      if (db === null) return -1;
      return da - db;
    });
  }

  function renderHome() {
    var policies = store.policies;

    // 汇总分层
    var counts = { overdue: 0, urgent: 0, focus: 0, remind: 0 };
    policies.forEach(function (r) {
      var p = priorityOf(policyDays(r));
      if (counts[p.key] !== undefined) counts[p.key]++;
    });
    var summary = [
      { cls: 'overdue', num: counts.overdue, label: '已逾期' },
      { cls: 'urgent', num: counts.urgent, label: '紧急 ≤30天' },
      { cls: 'focus', num: counts.focus, label: '重点 31–60天' },
      { cls: 'remind', num: counts.remind, label: '提醒 61–90天' }
    ];
    $('#homeSummary').innerHTML = summary.map(function (s) {
      return '<div class="summary-card ' + s.cls + '"><div class="num">' + s.num + '</div><div class="label">' + esc(s.label) + '</div></div>';
    }).join('');

    // 保单待办
    var homeList = sortPoliciesForHome(policies);
    $('#homePolicyList').innerHTML = homeList.length
      ? homeList.map(function (r, i) { return renderCard('policies', r, store.policies.indexOf(r)); }).join('')
      : emptyHtml('暂无保单记录');

    // 其他待跟进记录：咨询 / 商机 / 回访
    var recordItems = [];
    ['inquiries', 'leads', 'visits'].forEach(function (ek) {
      store[ek].forEach(function (r) {
        if (r['下次跟进日期']) recordItems.push({ entity: ek, record: r });
      });
    });
    recordItems.sort(function (a, b) {
      return a.record['下次跟进日期'] < b.record['下次跟进日期'] ? -1 : 1;
    });
    $('#homeRecordList').innerHTML = recordItems.length
      ? recordItems.map(function (it) {
          var badge = '<span class="badge status">' + esc(ENTITIES[it.entity].shortLabel) + '</span>';
          return renderCard(it.entity, it.record, store[it.entity].indexOf(it.record), badge);
        }).join('')
      : emptyHtml('暂无带跟进日期的咨询 / 商机 / 回访记录');

    var dueCount = policies.filter(function (r) {
      var d = policyDays(r); return d !== null && d < 0;
    }).length;
    $('#homeReminderNote').innerHTML =
      '提示：优先级按满期/续保日期自动分层 —— 已逾期（<0天）、紧急（≤30天）、重点（31–60天）、提醒（61–90天）、观察（>90天）。' +
      '本次计算依据本机当天日期；页面内提醒仅作服务跟进提示，不构成投保、续保或理赔承诺。' +
      (dueCount > 0 ? ' 当前有 ' + dueCount + ' 条保单已逾期，请优先核对保障是否空档。' : '');
  }

  /* ================= 客户保单视图 ================= */
  function filteredPolicies() {
    var kw = ($('#policySearch').value || '').trim().toLowerCase();
    var cat = $('#policyCategoryFilter').value;
    var sort = $('#policySort').value;
    var list = store.policies.filter(function (r) {
      if (cat && r['客户类别'] !== cat) return false;
      if (kw) {
        var hay = ['客户姓名', '联系方式', '保单号', '险种/产品', '现有保障简述'].map(function (k) { return r[k] || ''; }).join(' ').toLowerCase();
        if (hay.indexOf(kw) === -1) return false;
      }
      return true;
    });
    list.sort(function (a, b) {
      if (sort === 'followDate') {
        var fa = a['下次跟进日期'], fb = b['下次跟进日期'];
        if (fa && fb) return fa < fb ? -1 : 1;
        if (fa) return -1; if (fb) return 1;
      } else if (sort === 'status') {
        return (a['跟进状态'] || '').localeCompare(b['跟进状态'] || '', 'zh-CN');
      }
      var da = policyDays(a), db = policyDays(b);
      if (da === null) return 1; if (db === null) return -1;
      return da - db;
    });
    return list;
  }

  function renderPolicies() {
    var list = filteredPolicies();
    $('#policyList').innerHTML = list.length
      ? list.map(function (r) { return renderCard('policies', r, store.policies.indexOf(r)); }).join('')
      : emptyHtml('没有符合条件的保单记录');
  }

  /* ================= 业务记录视图 ================= */
  function renderRecordTabs() {
    $('#recordTabs').innerHTML = RECORD_ENTITY_ORDER.map(function (ek) {
      return '<button class="sub-tab' + (ek === currentRecordTab ? ' active' : '') + '" data-tab="' + ek + '" type="button">' +
        esc(ENTITIES[ek].shortLabel) + '（' + store[ek].length + '）</button>';
    }).join('');
  }

  function filteredRecords() {
    var kw = ($('#recordSearch').value || '').trim().toLowerCase();
    var list = store[currentRecordTab].filter(function (r) {
      if (!kw) return true;
      var hay = Object.keys(r).map(function (k) { return r[k] || ''; }).join(' ').toLowerCase();
      return hay.indexOf(kw) !== -1;
    });
    return list;
  }

  function renderRecords() {
    renderRecordTabs();
    var list = filteredRecords();
    $('#recordList').innerHTML = list.length
      ? list.map(function (r) { return renderCard(currentRecordTab, r, store[currentRecordTab].indexOf(r)); }).join('')
      : emptyHtml('没有符合条件的' + ENTITIES[currentRecordTab].label + '记录');
  }

  /* ================= 素材库视图 ================= */
  function filteredMaterials() {
    var st = $('#materialStatusFilter').value;
    var cat = $('#materialCategoryFilter').value;
    return store.materials.filter(function (r) {
      if (st && r['素材状态'] !== st) return false;
      if (cat && r['险种类别'] !== cat) return false;
      return true;
    });
  }

  function renderMaterials() {
    var list = filteredMaterials();
    $('#materialList').innerHTML = list.length
      ? list.map(function (r) { return renderCard('materials', r, store.materials.indexOf(r)); }).join('')
      : emptyHtml('暂无素材记录');
  }

  /* ================= 路由 ================= */
  var viewTitles = {
    home: '续保跟进 · 今日待办',
    policies: '客户保单台账',
    records: '业务服务记录',
    materials: '自媒体素材库',
    settings: '数据管理与合规',
    compliance: '合规说明与免责口径'
  };

  function switchView(view) {
    currentView = view;
    if (view === 'policies' || view === 'records' || view === 'materials') lastBusinessView = view;
    $$('.view').forEach(function (v) { v.classList.toggle('active', v.dataset.view === view); });
    $$('.nav-item').forEach(function (n) { n.classList.toggle('active', n.dataset.nav === view); });
    $('#headerTitle').textContent = viewTitles[view] || '续保跟进台账';
    renderView();
    window.scrollTo(0, 0);
  }

  function renderView() {
    if (currentView === 'home') renderHome();
    else if (currentView === 'policies') renderPolicies();
    else if (currentView === 'records') renderRecords();
    else if (currentView === 'materials') renderMaterials();
    else if (currentView === 'settings') renderSettings();
  }

  /* ================= 弹窗：新增 / 编辑 ================= */
  function openModal(entityKey, index) {
    editingEntity = entityKey;
    editingIndex = index === undefined ? -1 : index;
    var entity = ENTITIES[entityKey];
    $('#modalTitle').textContent = (editingIndex >= 0 ? '编辑' : '新增') + ' · ' + entity.label;

    var existing = editingIndex >= 0 ? store[entityKey][editingIndex] : null;
    var form = $('#recordForm');
    form.innerHTML = getFields(entityKey).map(function (f) {
      var val = existing ? existing[f.key] || '' : '';
      var control;
      if (f.type === 'select') {
        control = '<select class="form-control" data-key="' + esc(f.key) + '">' +
          '<option value="">请选择</option>' +
          f.options.map(function (o) { return '<option' + (val === o ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') +
          '</select>';
      } else if (f.type === 'textarea') {
        control = '<textarea class="form-control" data-key="' + esc(f.key) + '" placeholder="请输入' + esc(f.label) + '">' + esc(val) + '</textarea>';
      } else {
        control = '<input class="form-control" type="' + (f.type === 'date' ? 'date' : 'text') + '" data-key="' + esc(f.key) + '" value="' + esc(val) + '" placeholder="请输入' + esc(f.label) + '">';
      }
      var inner = f.type === 'textarea' && f.voice
        ? '<div class="voice-wrap">' + control + '<button type="button" class="mic-btn" data-mic aria-label="语音录入">🎤</button></div>'
        : control;
      return '<div class="form-field"><label>' + esc(f.label) + '</label>' + inner + '</div>';
    }).join('');

    // 绑定语音按钮
    form.querySelectorAll('.mic-btn').forEach(function (btn) {
      var input = btn.parentNode.querySelector('.form-control');
      bindVoice(btn, input);
    });

    $('#modalMask').hidden = false;
  }

  function closeModal() { $('#modalMask').hidden = true; editingEntity = null; editingIndex = -1; }

  function saveModal() {
    if (!editingEntity) return;
    var record = {};
    getFields(editingEntity).forEach(function (f) {
      var el = $('#recordForm').querySelector('[data-key="' + CSS.escape(f.key) + '"]');
      record[f.key] = el ? el.value.trim() : '';
    });
    upsertRecord(editingEntity, record, editingIndex);
    toast(editingIndex >= 0 ? '已更新记录' : '已新增记录');
    closeModal();
    renderView();
  }

  /* ================= 语音录入（Web Speech API，含降级） ================= */
  var activeRecognition = null;
  function bindVoice(btn, input) {
    btn.addEventListener('click', function () {
      var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        toast('当前浏览器不支持语音录入，请手动输入文字', 'error');
        return;
      }
      if (activeRecognition) { try { activeRecognition.stop(); } catch (e) {} }
      var rec = new SR();
      rec.lang = 'zh-CN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      activeRecognition = rec;
      btn.classList.add('recording');
      rec.onresult = function (e) {
        var text = e.results[0][0][0].transcript;
        input.value = input.value.trim() ? input.value.trim() + ' ' + text : text;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      };
      rec.onerror = function () {
        toast('语音识别未成功（权限/网络/浏览器限制），请手动输入', 'error');
      };
      rec.onend = function () { btn.classList.remove('recording'); activeRecognition = null; };
      try { rec.start(); } catch (e) { toast('语音启动失败，请手动输入', 'error'); btn.classList.remove('recording'); }
    });
  }

  /* ================= 导入 / 导出 ================= */
  function csvEscape(v) {
    v = (v === null || v === undefined) ? '' : String(v);
    if (/[",\r\n]/.test(v)) return '"' + v.replace(/"/g, '""') + '"';
    return v;
  }
  function toCSV(entityKey) {
    var fields = getFields(entityKey);
    var headers = fields.map(function (f) { return f.label; });
    var rows = store[entityKey].map(function (r) {
      return fields.map(function (f) { return csvEscape(r[f.key]); }).join(',');
    });
    return '﻿' + [headers.join(','), rows.join('\r\n')].join('\r\n');
  }
  function parseCSV(text) {
    if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
    var rows = [], row = [], cell = '', inQuotes = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (inQuotes) {
        if (c === '"') {
          if (text[i + 1] === '"') { cell += '"'; i++; } else { inQuotes = false; }
        } else cell += c;
      } else {
        if (c === '"') inQuotes = true;
        else if (c === ',') { row.push(cell); cell = ''; }
        else if (c === '\n' || c === '\r') {
          if (c === '\r' && text[i + 1] === '\n') i++;
          row.push(cell); rows.push(row); row = []; cell = '';
        } else cell += c;
      }
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    if (!rows.length) return [];
    var headers = rows[0].map(function (h) { return h.trim(); });
    return rows.slice(1).filter(function (r) { return r.some(function (v) { return v && v.trim(); }); })
      .map(function (r) {
        var obj = {};
        headers.forEach(function (h, idx) { obj[h] = (r[idx] || '').trim(); });
        return obj;
      });
  }

  function download(filename, content, mime) {
    var blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 300);
  }

  function exportJSON() {
    var payload = { app: 'insurance-ledger-web-prototype', version: 1, exportedAt: new Date().toISOString(), data: store };
    download('续保台账备份_' + todayStr() + '.json', JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
    toast('已导出 JSON 备份');
  }

  function exportCSV() {
    var view = (currentView === 'policies' || currentView === 'records' || currentView === 'materials') ? currentView : lastBusinessView;
    var entityKey = view === 'policies' ? 'policies'
      : view === 'materials' ? 'materials'
      : view === 'records' ? currentRecordTab : null;
    if (!entityKey) { toast('请先在保单 / 记录 / 素材视图中选择要导出的内容', 'error'); return; }
    download(ENTITIES[entityKey].label + '_' + todayStr() + '.csv', toCSV(entityKey), 'text/csv;charset=utf-8');
    toast('已导出 ' + ENTITIES[entityKey].label + ' CSV');
  }

  function importFile(file) {
    var reader = new FileReader();
    var name = file.name.toLowerCase();
    reader.onload = function () {
      var text = reader.result;
      if (name.endsWith('.json')) {
        var payload;
        try { payload = JSON.parse(text); } catch (e) { toast('JSON 解析失败，请检查文件格式', 'error'); return; }
        var data = payload && payload.data ? payload.data : payload;
        var next = emptyStore();
        var ok = false;
        Object.keys(ENTITIES).forEach(function (ek) {
          if (Array.isArray(data[ek])) { next[ek] = data[ek]; ok = true; }
        });
        if (!ok) { toast('未在文件中找到可识别的台账数据', 'error'); return; }
        if (!confirm('导入 JSON 将覆盖当前本地全部记录，建议先导出备份。确认继续？')) return;
        store = next; persist(); renderView(); toast('JSON 导入完成');
      } else {
        var target = $('#importTarget').value;
        if (!target) { toast('请先选择 CSV 导入到哪张记录表', 'error'); return; }
        var rows = parseCSV(text);
        if (!rows.length) { toast('CSV 中没有可导入的数据行', 'error'); return; }
        var fields = getFields(target);
        var imported = rows.map(function (row) {
          var rec = {};
          fields.forEach(function (f) { rec[f.key] = row[f.label] !== undefined ? row[f.label] : ''; });
          return rec;
        });
        store[target] = store[target].concat(imported);
        persist(); renderView();
        toast('已导入 ' + imported.length + ' 条到' + ENTITIES[target].label);
      }
    };
    reader.readAsText(file, 'UTF-8');
  }

  function clearAll() {
    if (!confirm('确认清空本地全部台账记录？此操作不可撤销，请先导出备份。')) return;
    if (!confirm('再次确认：所有保单、记录与素材都将从本机浏览器删除。')) return;
    store = emptyStore(); persist(); renderView(); toast('本地数据已清空');
  }

  /* ================= 通知权限 ================= */
  function refreshNotifyStatus() {
    var el = $('#notifyStatus');
    if (!('Notification' in window)) { el.textContent = '当前浏览器不支持通知'; return; }
    el.textContent = '当前状态：' + Notification.permission;
  }

  function requestNotify() {
    if (!('Notification' in window)) { toast('当前浏览器不支持通知', 'error'); return; }
    Notification.requestPermission().then(function (p) {
      refreshNotifyStatus();
      toast('通知权限：' + p);
    }).catch(function () { toast('通知权限申请失败', 'error'); });
  }

  /* ================= 设置页 / 合规页 ================= */
  function renderSettings() {
    refreshNotifyStatus();
    $('#aboutVersion').innerHTML =
      '<p>当前版本：本地静态网页原型 v1.0 —— 无需安装、无需联网即可运行核心功能；数据仅存于本机浏览器。</p>' +
      '<p>后续可选路径：① 打包安卓 APK：可通过 Capacitor 等框架将本网页封装为原生应用；② 微信小程序：需要微信开发者账号、小程序主体认证与审核，并改用小程序专属 API，不能直接照搬网页；③ 当前版本不接入微信聊天记录；④ 正式业务使用前，建议补充定期备份、访问权限与个人信息保护合规评估。</p>';
  }

  var COMPLIANCE = [
    { h: '一、合规底线（所有类别通用）', items: [
      '本台账仅用于本人业务跟进中的服务提醒、保单信息核对与资料整理；沟通以了解现状、提醒保障期间为主，不强推产品。',
      '不承诺赔付结果、理赔速度、保费折扣、费率优惠或保障收益；不使用“必赔”“全包”“零风险”“最好”“绝对”等绝对化用语。',
      '不自动拨号、不自动群发消息；投保申请、保全变更、缴费支付等操作须由客户本人通过正式渠道完成，代理人不代为提交投保或支付。',
      '保险责任、保额、保费、免责条款、等待期、续保条件及最终承保结论，均以正式保险条款、投保单及保险公司核保结果为准。',
      '客户明确表示不需要时礼貌结束并记录状态，不反复纠缠；沟通时间与频次尊重客户意愿。',
      '客户姓名、联系方式、保单号等个人信息仅限业务跟进使用，妥善保管，不对外泄露。'
    ]},
    { h: '二、五类业务沟通要点与禁忌口径', items: [
      '产险：核对保单到期时间、保险标的（车辆/房产/财物等）信息与承保险种；不承诺“续保一定按原价”“不会涨价”“出险肯定赔”。',
      '寿险：提醒保单周年日/满期、缴费状态与受益人信息核对；不承诺分红/收益水平，不使用“稳赚”“保底高收益”，不替客户决定退保或加保。',
      '健康险：核对保障期间、续保条件与健康资料；不承诺“保证续保”“什么病都能报”，不夸大既往症可保范围。',
      '意健险：核对意外伤害保障期间与被保险人范围；不承诺“任何意外都赔”，不省略免责与职业类别限制说明。',
      '团体险：核对员工名册、人数与保障期间；不承诺团体名单可随时无条件变更，不代单位承诺保费与承保结果。'
    ]},
    { h: '三、记录与素材披露边界', items: [
      '咨询、保全、理赔记录仅用于内部服务跟进与资料整理，不构成保险合同、投保承诺或理赔承诺。',
      '理赔结论仅记录保险公司正式结论；结论出具前不得预判赔付金额或赔付结果。',
      '对外素材必须匿名脱敏：不写客户姓名、电话、证件号、保单号、车牌、住址、医院或病历号；金额、就诊细节按需模糊处理。',
      '未公开的理赔过程、内部规则、具体赔付结论不得对外披露；案例展示需完全匿名或取得必要授权。',
      '素材只做科普和经验交流，不承诺赔付结果、保费折扣、保障收益，不评价同行，不使用绝对化宣传用语。'
    ]},
    { h: '四、个人信息保护', items: [
      '客户姓名、联系方式、保单号、家庭或企业情况、健康与出险信息等个人信息仅限业务跟进使用。',
      '本原型将数据保存在本机浏览器 localStorage，不向外部服务提交；清除浏览器缓存前请先导出备份。',
      '不在公开场合转发台账文件或截图；设备与文件应妥善保管。'
    ]},
    { h: '五、免责声明', items: [
      '保险责任、保额、保费、免责条款、等待期、续保条件、理赔结论与承保结果，均以正式保险条款、投保单、保险公司业务系统及核保/理赔结论为准。',
      '本应用提供的跟进提醒、优先级分层与素材记录仅为辅助工具，不构成投保建议、续保承诺、收益承诺或理赔承诺。'
    ]}
  ];

  function renderCompliance() {
    $('#complianceBody').innerHTML = COMPLIANCE.map(function (sec) {
      return '<h2>' + esc(sec.h) + '</h2><ul>' + sec.items.map(function (it) { return '<li>' + esc(it) + '</li>'; }).join('') + '</ul>';
    }).join('');
  }

  /* ================= 事件绑定 ================= */
  function bindEvents() {
    // 底部导航
    $$('.nav-item').forEach(function (n) {
      n.addEventListener('click', function () { switchView(n.dataset.nav); });
    });

    // 筛选 / 搜索
    $('#policySearch').addEventListener('input', renderPolicies);
    $('#policyCategoryFilter').addEventListener('change', renderPolicies);
    $('#policySort').addEventListener('change', renderPolicies);
    $('#recordSearch').addEventListener('input', renderRecords);
    $('#materialStatusFilter').addEventListener('change', renderMaterials);
    $('#materialCategoryFilter').addEventListener('change', renderMaterials);

    // 记录页签
    $('#recordTabs').addEventListener('click', function (e) {
      var btn = e.target.closest('.sub-tab');
      if (!btn) return;
      currentRecordTab = btn.dataset.tab;
      renderRecords();
    });

    // 新增按钮
    $('#btnAddPolicy').addEventListener('click', function () { openModal('policies'); });
    $('#btnAddRecord').addEventListener('click', function () { openModal(currentRecordTab); });
    $('#btnAddMaterial').addEventListener('click', function () { openModal('materials'); });

    // 列表内编辑 / 删除（事件委托）
    document.querySelector('.app-main').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-action]');
      if (!btn) return;
      var entity = btn.dataset.entity, index = Number(btn.dataset.index);
      if (btn.dataset.action === 'edit') openModal(entity, index);
      else if (btn.dataset.action === 'del') {
        if (confirm('确认删除这条记录？删除后不可恢复。')) { deleteRecord(entity, index); renderView(); toast('记录已删除'); }
      }
    });

    // 弹窗
    $('#btnModalClose').addEventListener('click', closeModal);
    $('#btnModalCancel').addEventListener('click', closeModal);
    $('#btnModalSave').addEventListener('click', saveModal);
    $('#modalMask').addEventListener('click', function (e) { if (e.target === $('#modalMask')) closeModal(); });

    // 导入导出
    $('#btnExportJSON').addEventListener('click', exportJSON);
    $('#btnExportCSV').addEventListener('click', exportCSV);
    $('#importFile').addEventListener('change', function () {
      if (this.files && this.files[0]) importFile(this.files[0]);
      this.value = '';
    });
    $('#btnClearData').addEventListener('click', clearAll);

    // 通知
    $('#btnNotifyPerm').addEventListener('click', requestNotify);

    // 合规页
    $('#btnCompliance').addEventListener('click', function () { renderCompliance(); switchView('compliance'); });
    $('#btnComplianceTop').addEventListener('click', function () { renderCompliance(); switchView('compliance'); });
    $('#btnComplianceBack').addEventListener('click', function () { switchView(currentView === 'compliance' ? 'settings' : currentView); });
  }

  /* ================= 初始化下拉选项 ================= */
  function initFilters() {
    var catSel = $('#policyCategoryFilter');
    OPTIONS.category.forEach(function (c) { catSel.add(new Option(c, c)); });

    var mSt = $('#materialStatusFilter');
    OPTIONS.materialStatus.forEach(function (s) { mSt.add(new Option(s, s)); });
    var mCat = $('#materialCategoryFilter');
    OPTIONS.category.forEach(function (c) { mCat.add(new Option(c, c)); });

    var imp = $('#importTarget');
    RECORD_ENTITY_ORDER.concat(['policies', 'materials']).forEach(function (ek) {
      imp.add(new Option(ENTITIES[ek].label, ek));
    });
  }

  /* ================= 启动 ================= */
  initFilters();
  bindEvents();
  switchView('home');
})();
