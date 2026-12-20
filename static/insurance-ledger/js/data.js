/* ============================================================
 * 平安保险客户续保跟进台账 · 网页原型  数据配置层
 * 字段口径与下拉选项严格对齐原 Excel 台账（15 个工作表）
 * 纯本地运行，无后端、无数据库、无外部网络请求
 * ============================================================ */

// 下拉选项：与 Excel 数据验证（数据有效性）逐条一致
var OPTIONS = {
  category: ['产险', '寿险', '健康险', '意健险', '团体险'],
  followStatus: ['待联系', '已联系', '跟进中', '方案已发送', '已续保', '已搁置', '暂无意向'],
  channel: ['电话', '微信', '到店', '转介绍', '线上平台', '其他'],
  topic: ['产品介绍', '条款解释', '保费测算', '社保对比', '保全咨询', '理赔咨询', '其他'],
  inquiryStatus: ['待回复', '已答复', '待跟进', '已关闭'],
  preserveType: ['投保人变更', '被保人变更', '受益人变更', '联系方式变更', '地址变更', '缴费账户变更', '保额调整', '减保', '退保', '复效', '批改', '其他'],
  submitChannel: ['柜面', '线上APP', '小程序', '电话', '代理人协助', '其他'],
  preserveProgress: ['待提交', '审核中', '已完成', '已退回', '已撤销'],
  claimStatus: ['已报案', '材料收集中', '审核中', '赔付决定', '已结案', '拒赔', '待补充材料'],
  source: ['转介绍', '老客户', '线上获客', '社区活动', '单位团体', '陌拜', '其他'],
  leadStage: ['初次接触', '需求沟通', '方案准备', '方案已发送', '意向跟进', '已成交', '搁置'],
  visitType: ['续保回访', '保全回访', '理赔回访', '定期关怀', '满意度回访', '其他'],
  materialSource: ['咨询', '保全', '理赔', '续保', '转介绍', '其他'],
  materialStatus: ['待整理', '选题中', '初稿', '已发布', '暂停']
};

/* 实体定义：key 即内部存储字段名（同时作为 CSV 表头），label 为界面与导出表头
 * type: text | textarea | date | select
 * voice: true 表示该多行/长文本字段旁提供麦克风语音录入按钮 */
var ENTITIES = {

  policies: {
    label: '客户保单',
    shortLabel: '保单',
    // 对应 Excel：总览-续保优先级 / 产险客户 / 寿险客户 / 健康险客户 / 意健险客户 / 团体险客户
    excelSheets: ['总览-续保优先级', '产险客户', '寿险客户', '健康险客户', '意健险客户', '团体险客户'],
    fields: [
      { key: '客户姓名', label: '客户姓名', type: 'text', voice: false },
      { key: '联系方式', label: '联系方式', type: 'text', voice: false },
      { key: '客户类别', label: '客户类别', type: 'select', options: OPTIONS.category },
      { key: '险种/产品', label: '险种/产品', type: 'text' },
      { key: '保单号', label: '保单号', type: 'text' },
      { key: '投保日期', label: '投保日期', type: 'date' },
      { key: '满期/续保日期', label: '满期/续保日期', type: 'date' },
      { key: '现有保障简述', label: '现有保障简述', type: 'textarea', voice: true },
      { key: '跟进状态', label: '跟进状态', type: 'select', options: OPTIONS.followStatus },
      { key: '最近联系时间', label: '最近联系时间', type: 'date' },
      { key: '下次跟进日期', label: '下次跟进日期', type: 'date' },
      { key: '备注', label: '备注', type: 'textarea', voice: true }
    ],
    // 计算列（不写入存储）
    computed: ['剩余天数', '优先级']
  },

  inquiries: {
    label: '客户咨询记录',
    shortLabel: '咨询',
    excelSheets: ['客户咨询记录'],
    fields: [
      { key: '咨询日期', label: '咨询日期', type: 'date' },
      { key: '渠道', label: '渠道', type: 'select', options: OPTIONS.channel },
      { key: '客户姓名', label: '客户姓名', type: 'text' },
      { key: '联系方式', label: '联系方式', type: 'text' },
      { key: '客户类别', label: '客户类别', type: 'select', options: OPTIONS.category },
      { key: '关联保单号', label: '关联保单号', type: 'text' },
      { key: '咨询主题', label: '咨询主题', type: 'select', options: OPTIONS.topic },
      { key: '客户诉求', label: '客户诉求', type: 'textarea', voice: true },
      { key: '答复要点', label: '答复要点', type: 'textarea', voice: true },
      { key: '待补充材料', label: '待补充材料', type: 'textarea', voice: true },
      { key: '责任人', label: '责任人', type: 'text' },
      { key: '状态', label: '状态', type: 'select', options: OPTIONS.inquiryStatus },
      { key: '下次跟进日期', label: '下次跟进日期', type: 'date' },
      { key: '备注', label: '备注', type: 'textarea', voice: true }
    ]
  },

  preservations: {
    label: '保全办理记录',
    shortLabel: '保全',
    excelSheets: ['保全办理记录'],
    fields: [
      { key: '受理日期', label: '受理日期', type: 'date' },
      { key: '客户姓名', label: '客户姓名', type: 'text' },
      { key: '联系方式', label: '联系方式', type: 'text' },
      { key: '客户类别', label: '客户类别', type: 'select', options: OPTIONS.category },
      { key: '关联保单号', label: '关联保单号', type: 'text' },
      { key: '保全类型', label: '保全类型', type: 'select', options: OPTIONS.preserveType },
      { key: '申请内容', label: '申请内容', type: 'textarea', voice: true },
      { key: '材料清单', label: '材料清单', type: 'textarea', voice: true },
      { key: '提交渠道', label: '提交渠道', type: 'select', options: OPTIONS.submitChannel },
      { key: '办理进度', label: '办理进度', type: 'select', options: OPTIONS.preserveProgress },
      { key: '完成日期', label: '完成日期', type: 'date' },
      { key: '回执或凭证编号', label: '回执或凭证编号', type: 'text' },
      { key: '备注', label: '备注', type: 'textarea', voice: true }
    ]
  },

  claims: {
    label: '理赔办理记录',
    shortLabel: '理赔',
    excelSheets: ['理赔办理记录'],
    fields: [
      { key: '报案日期', label: '报案日期', type: 'date' },
      { key: '出险日期', label: '出险日期', type: 'date' },
      { key: '客户姓名', label: '客户姓名', type: 'text' },
      { key: '联系方式', label: '联系方式', type: 'text' },
      { key: '客户类别', label: '客户类别', type: 'select', options: OPTIONS.category },
      { key: '关联保单号', label: '关联保单号', type: 'text' },
      { key: '出险原因与经过', label: '出险原因与经过', type: 'textarea', voice: true },
      { key: '涉及险种', label: '涉及险种', type: 'text' },
      { key: '材料清单', label: '材料清单', type: 'textarea', voice: true },
      { key: '提交日期', label: '提交日期', type: 'date' },
      { key: '审核状态', label: '审核状态', type: 'select', options: OPTIONS.claimStatus },
      { key: '理赔结论', label: '理赔结论', type: 'textarea', voice: true },
      { key: '赔付或到账日期', label: '赔付或到账日期', type: 'date' },
      { key: '客户反馈与复盘', label: '客户反馈与复盘', type: 'textarea', voice: true },
      { key: '备注', label: '备注', type: 'textarea', voice: true }
    ]
  },

  profiles: {
    label: '客户基础档案',
    shortLabel: '档案',
    excelSheets: ['客户基础档案'],
    fields: [
      { key: '客户姓名', label: '客户姓名', type: 'text' },
      { key: '联系方式', label: '联系方式', type: 'text' },
      { key: '客户类别', label: '客户类别', type: 'select', options: OPTIONS.category },
      { key: '家庭或企业情况', label: '家庭或企业情况', type: 'textarea', voice: true },
      { key: '客户来源', label: '客户来源', type: 'select', options: OPTIONS.source },
      { key: '标签', label: '标签', type: 'text' },
      { key: '偏好', label: '偏好', type: 'textarea', voice: true },
      { key: '重要日期', label: '重要日期', type: 'date' },
      { key: '备注', label: '备注', type: 'textarea', voice: true }
    ]
  },

  leads: {
    label: '商机与转介绍',
    shortLabel: '商机',
    excelSheets: ['商机与转介绍'],
    fields: [
      { key: '记录日期', label: '记录日期', type: 'date' },
      { key: '客户姓名', label: '客户姓名', type: 'text' },
      { key: '联系方式', label: '联系方式', type: 'text' },
      { key: '客户类别', label: '客户类别', type: 'select', options: OPTIONS.category },
      { key: '潜在需求', label: '潜在需求', type: 'textarea', voice: true },
      { key: '家庭成员或企业员工', label: '家庭成员或企业员工', type: 'text' },
      { key: '意向险种', label: '意向险种', type: 'text' },
      { key: '推荐人', label: '推荐人', type: 'text' },
      { key: '阶段', label: '阶段', type: 'select', options: OPTIONS.leadStage },
      { key: '下次跟进日期', label: '下次跟进日期', type: 'date' },
      { key: '备注', label: '备注', type: 'textarea', voice: true }
    ]
  },

  visits: {
    label: '服务回访记录',
    shortLabel: '回访',
    excelSheets: ['服务回访记录'],
    fields: [
      { key: '回访日期', label: '回访日期', type: 'date' },
      { key: '客户姓名', label: '客户姓名', type: 'text' },
      { key: '联系方式', label: '联系方式', type: 'text' },
      { key: '客户类别', label: '客户类别', type: 'select', options: OPTIONS.category },
      { key: '回访类型', label: '回访类型', type: 'select', options: OPTIONS.visitType },
      { key: '反馈', label: '反馈', type: 'textarea', voice: true },
      { key: '待办', label: '待办', type: 'textarea', voice: true },
      { key: '下次跟进日期', label: '下次跟进日期', type: 'date' },
      { key: '备注', label: '备注', type: 'textarea', voice: true }
    ]
  },

  materials: {
    label: '自媒体素材记录',
    shortLabel: '素材',
    excelSheets: ['自媒体素材记录'],
    fields: [
      { key: '记录日期', label: '记录日期', type: 'date' },
      { key: '素材来源', label: '素材来源', type: 'select', options: OPTIONS.materialSource },
      { key: '险种类别', label: '险种类别', type: 'select', options: OPTIONS.category },
      { key: '场景标签', label: '场景标签', type: 'text' },
      { key: '案件一句话摘要（匿名）', label: '案件一句话摘要（匿名）', type: 'textarea', voice: true },
      { key: '客户原始困惑', label: '客户原始困惑', type: 'textarea', voice: true },
      { key: '冷门点/卡点/反常识点', label: '冷门点/卡点/反常识点', type: 'textarea', voice: true },
      { key: '处理思路或结论', label: '处理思路或结论', type: 'textarea', voice: true },
      { key: '可提炼知识点', label: '可提炼知识点', type: 'textarea', voice: true },
      { key: '合规脱敏检查', label: '合规脱敏检查', type: 'select', options: ['已脱敏（无姓名/电话/证件号/保单号/车牌/住址/病历号）', '待检查', '不适用'] },
      { key: '分享角度', label: '分享角度', type: 'textarea', voice: true },
      { key: '候选标题1', label: '候选标题1', type: 'text' },
      { key: '候选标题2', label: '候选标题2', type: 'text' },
      { key: '候选标题3', label: '候选标题3', type: 'text' },
      { key: '话题标签', label: '话题标签', type: 'text' },
      { key: '素材状态', label: '素材状态', type: 'select', options: OPTIONS.materialStatus },
      { key: '发布平台', label: '发布平台', type: 'text' },
      { key: '发布日期', label: '发布日期', type: 'date' },
      { key: '链接或数据复盘', label: '链接或数据复盘', type: 'textarea', voice: true },
      { key: '备注', label: '备注', type: 'textarea', voice: true }
    ]
  }
};

// 业务记录模块下的子表顺序（业务记录 Tab）
var RECORD_ENTITY_ORDER = ['inquiries', 'preservations', 'claims', 'profiles', 'leads', 'visits'];

var STORAGE_KEY = 'insuranceLedgerApp.v1';

/* ---------- 本地存储 ---------- */
function emptyStore() {
  var store = {};
  Object.keys(ENTITIES).forEach(function (k) { store[k] = []; });
  return store;
}

function loadStore() {
  var store = emptyStore();
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      var parsed = JSON.parse(raw);
      Object.keys(ENTITIES).forEach(function (k) {
        if (Array.isArray(parsed[k])) store[k] = parsed[k];
      });
    } else {
      // 首次启动写入一行明确标注的演示数据（虚构、匿名，便于演示界面）
      store = demoStore();
      saveStore(store);
    }
  } catch (e) {
    console.error('读取本地数据失败：', e);
    store = emptyStore();
  }
  return store;
}

function saveStore(store) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch (e) {
    console.error('保存本地数据失败：', e);
    toast('本地保存失败：浏览器存储不可用或空间不足', 'error');
  }
}

function demoStore() {
  var s = emptyStore();
  s.policies.push({
    '客户姓名': '【示例】张女士',
    '联系方式': '138****0000',
    '客户类别': '健康险',
    '险种/产品': '示例：百万医疗类产品（以正式条款为准）',
    '保单号': 'DEMO-0001',
    '投保日期': '2026-01-10',
    '满期/续保日期': '2027-01-09',
    '现有保障简述': '【示例数据】演示用记录，非真实客户；正式录入须以保单资料为准。',
    '跟进状态': '跟进中',
    '最近联系时间': '2026-12-15',
    '下次跟进日期': '2026-12-22',
    '备注': '【示例数据】可在“数据管理”中清空；请勿在正式记录中编造客户信息。'
  });
  s.inquiries.push({
    '咨询日期': '2026-12-18',
    '渠道': '微信',
    '客户姓名': '【示例】李先生',
    '联系方式': '139****0000',
    '客户类别': '产险',
    '关联保单号': '',
    '咨询主题': '条款解释',
    '客户诉求': '【示例数据】演示咨询诉求的填写方式。',
    '答复要点': '【示例数据】答复要点仅作内部记录，具体责任以正式条款为准。',
    '待补充材料': '',
    '责任人': '',
    '状态': '待跟进',
    '下次跟进日期': '2026-12-25',
    '备注': '【示例数据】'
  });
  s.materials.push({
    '记录日期': '2026-12-19',
    '素材来源': '咨询',
    '险种类别': '健康险',
    '场景标签': '健康告知',
    '案件一句话摘要（匿名）': '【示例数据】匿名摘要，不出现任何身份信息。',
    '客户原始困惑': '【示例数据】客户常见困惑记录。',
    '冷门点/卡点/反常识点': '【示例数据】反常识知识点。',
    '处理思路或结论': '【示例数据】处理思路；对外结论以保险公司正式结论为准。',
    '可提炼知识点': '【示例数据】可科普知识点。',
    '合规脱敏检查': '已脱敏（无姓名/电话/证件号/保单号/车牌/住址/病历号）',
    '分享角度': '【示例数据】科普角度，不承诺赔付结果。',
    '候选标题1': '【示例】标题方向一',
    '候选标题2': '',
    '候选标题3': '',
    '话题标签': '#保险科普 #示例',
    '素材状态': '选题中',
    '发布平台': '',
    '发布日期': '',
    '链接或数据复盘': '',
    '备注': '【示例数据】对外发布前须再次脱敏并核对宣传口径。'
  });
  return s;
}

// 导出到全局
if (typeof window !== 'undefined') {
  window.OPTIONS = OPTIONS;
  window.ENTITIES = ENTITIES;
  window.RECORD_ENTITY_ORDER = RECORD_ENTITY_ORDER;
  window.STORAGE_KEY = STORAGE_KEY;
  window.loadStore = loadStore;
  window.saveStore = saveStore;
  window.emptyStore = emptyStore;
}
