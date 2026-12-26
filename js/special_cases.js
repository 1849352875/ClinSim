window.ClinSim = window.ClinSim || {};

window.ClinSim.SPECIAL_CASES = [
  // ==================== 特殊病例 1：重症新型冠状病毒感染（COVID-19 · 沉默性低氧） ====================
  {
    id: 'case_covid19',
    title: '【新冠重型】自觉“不喘”但血氧 86% 的大爷',
    department: 'infect',
    isSpecial: true,
    recommendedModes: ['outpatient', 'emergency', 'inpatient'],
    difficulty: '中级 · 沉默性低氧',
    tags: ['感染科', '呼吸内科', '乙类传染病', '新冠'],
    patient: {
      name: '赵国安',
      gender: '男',
      age: 71,
      arrival: '发热门诊/急诊来诊 · 主诉“反复发热、干咳、乏力 6 天”',
      persona: '脾气随和的退休老教师，虽然指脉氧只有 86%，但自己反而觉得“没咋喘不上气，就是浑身没劲儿、嗅觉不灵了”。有 2 型糖尿病 12 年、高血压 8 年，家里老伴前几天也发烧嗓子痛。',
      allergy: '无药物过敏史',
      initialVitals: { hr: 106, sbp: 136, dbp: 82, spo2: 86, rr: 24, temp: 38.7, gcs: '清醒 (15)' }
    },
    deterioration: {
      triggerTurn: 6,
      preventedByExam: 'img_chest_ct',
      preventedByMed: 'med_methylpred',
      collapseReason: '沉默性低氧血症骤然失代偿，进展为急性呼吸窘迫综合征 (ARDS)，SpO₂ 跌至 74%！',
      collapsedVitals: { hr: 134, sbp: 96, dbp: 58, spo2: 74, rr: 34, temp: 39.2, gcs: '烦躁嗜睡 (12)' },
      requiredRescue: ['rescue_o2', 'rescue_prone_o2'],
      stabilizedVitals: { hr: 102, sbp: 124, dbp: 76, spo2: 94, rr: 22, temp: 38.3, gcs: '清醒 (15)' }
    },
    symptoms: [
      { id: 's_cov_fever', name: '发热 (38.7°C)、干咳、乏力 6 天', category: '主诉', revealedBy: 'initial', isCritical: false },
      { id: 's_cov_hypoxia', name: '静息 SpO₂ 86%（典型“沉默性低氧血症”）', category: '体征', revealedBy: 'initial', isCritical: true },
      { id: 's_cov_epi', name: '家庭聚集性发病（老伴 1 周前发热咽痛）+ 嗅觉减退', category: '流行病学史', revealedBy: 'interview:epi', isCritical: false },
      { id: 's_cov_risk', name: '高龄(71岁) + 2型糖尿病 + 高血压（重症高危人群）', category: '既往史', revealedBy: 'interview:history', isCritical: true },
      { id: 's_cov_rales', name: '双肺底可闻及细湿啰音/爆裂音', category: '体征', revealedBy: 'exam:pe_cardiopulm', isCritical: false },
      { id: 's_cov_lymph', name: '血常规：淋巴细胞绝对值明显降低 (0.52×10⁹/L)，CRP 升高', category: '检验', revealedBy: 'exam:lab_cbc', isCritical: false },
      { id: 's_cov_pcr', name: '新冠病毒核酸/抗原阳性 (SARS-CoV-2 +)', category: '病原学', revealedBy: 'exam:lab_flu_covid', isCritical: true },
      { id: 's_cov_abg', name: '血气：Ⅰ型呼吸衰竭（PaO₂ 54 mmHg，氧合指数 257）', category: '检验', revealedBy: 'exam:lab_abg', isCritical: true },
      { id: 's_cov_ct', name: '胸部 HRCT：双肺外带多发斑片状磨玻璃影 (GGO) 伴铺路石征', category: '影像', revealedBy: 'exam:img_chest_ct', isCritical: true }
    ],
    interviewTopics: [
      {
        id: 'epi',
        label: '问接触史与嗅觉味觉变化',
        keywords: ['接触', '家人', '老伴', '聚集', '嗅觉', '味觉', '嗓子', '流行病'],
        patientReply: '上周我老伴先开始发烧、刀片嗓，在家躺了四天。我从前天开始闻不到饭菜味了，光干咳没啥黄痰。',
        unlocks: ['s_cov_epi']
      },
      {
        id: 'history',
        label: '问基础病与平时服药（疫苗接种史）',
        keywords: ['基础病', '糖尿病', '高血压', '既往', '吃药', '疫苗', '病史'],
        patientReply: '我有糖尿病十二年、高血压八年，平时吃二甲双胍和氨氯地平。去年以后就没再打过加强针了。',
        unlocks: ['s_cov_risk']
      },
      {
        id: 'allergy',
        label: '问过敏史',
        keywords: ['过敏'],
        patientReply: '没有什么药物过敏。',
        unlocks: []
      }
    ],
    examResults: {
      pe_cardiopulm: {
        summary: '呼吸略促（24次/分），双肺下野及背侧可闻及散在吸气末细湿啰音，心率 106 bpm，律齐。',
        unlocks: ['s_cov_rales']
      },
      lab_cbc: {
        table: [
          { name: '白细胞 (WBC)', val: '5.1', unit: '×10⁹/L', ref: '3.5-9.5', flag: 'N' },
          { name: '淋巴细胞绝对值 (LYM#)', val: '0.52', unit: '×10⁹/L', ref: '1.1-3.2', flag: 'CRIT' },
          { name: '超敏 CRP', val: '78.4', unit: 'mg/L', ref: '< 10', flag: 'H' }
        ],
        unlocks: ['s_cov_lymph']
      },
      lab_flu_covid: {
        table: [
          { name: '新型冠状病毒 (SARS-CoV-2) 核酸', val: '阳性 (+) Ct=21', unit: '', ref: '阴性', flag: 'CRIT' },
          { name: '甲/乙型流感病毒核酸', val: '阴性 (-)', unit: '', ref: '阴性', flag: 'N' }
        ],
        unlocks: ['s_cov_pcr']
      },
      lab_resp_pcr: {
        table: [
          { name: '新型冠状病毒 (SARS-CoV-2)', val: '阳性 (+)', unit: '', ref: '阴性', flag: 'CRIT' },
          { name: '甲乙流 / 支原体 / 腺病毒', val: '全阴性 (-)', unit: '', ref: '阴性', flag: 'N' }
        ],
        unlocks: ['s_cov_pcr']
      },
      lab_abg: {
        table: [
          { name: 'pH', val: '7.46', unit: '', ref: '7.35-7.45', flag: 'H' },
          { name: 'PaO₂ (吸空气)', val: '54', unit: 'mmHg', ref: '80-100', flag: 'CRIT' },
          { name: 'PaCO₂', val: '31', unit: 'mmHg', ref: '35-45', flag: 'L' },
          { name: '氧合指数 (PaO₂/FiO₂)', val: '257', unit: 'mmHg', ref: '> 400', flag: 'CRIT' }
        ],
        unlocks: ['s_cov_abg']
      },
      img_chest_ct: {
        summary: '双肺外带及胸膜下见多发斑片状磨玻璃密度影 (GGO)，部分伴小叶间隔增厚（铺路石征），受累面积约占全肺 40%，符合重型病毒性肺炎表现。',
        unlocks: ['s_cov_ct']
      },
      img_cxr: {
        summary: '双肺中下野见模糊斑片状渗出影，外带明显。',
        unlocks: []
      }
    },
    differentialPool: [
      { id: 'dx_covid19', name: '新型冠状病毒感染（重型 · 病毒性肺炎）', expected: ['s_cov_fever', 's_cov_hypoxia', 's_cov_epi', 's_cov_risk', 's_cov_lymph', 's_cov_pcr', 's_cov_abg', 's_cov_ct'], excluding: [] },
      { id: 'dx_flu', name: '重症甲型流感肺炎', expected: ['s_cov_fever', 's_cov_hypoxia', 's_cov_ct'], excluding: ['s_cov_pcr'] },
      { id: 'dx_cap', name: '细菌性社区获得性肺炎', expected: ['s_cov_fever', 's_cov_rales'], excluding: ['s_cov_pcr'] },
      { id: 'dx_pte', name: '急性肺血栓栓塞症', expected: ['s_cov_hypoxia'], excluding: ['s_cov_ct'] }
    ],
    consultResponses: {
      infect: '【感染内科会诊】高龄+糖尿病+静息 SpO₂ 86% 属于明确重型新冠（典型“沉默性低氧”）！立即吸氧+清醒俯卧位通气，予奈玛特韦/利托那韦抗病毒（注意核查降压药/他汀相互作用）、地塞米松/甲泼尼龙抗炎及低分子肝素预防血栓，单间/呼吸道隔离收治。',
      resp: '【呼吸内科会诊】氧合指数 257 mmHg，建议立即上高流量吸氧或 HFNC 并坚持俯卧位通气，警惕 48 小时内进展为 ARDS。'
    },
    diagnosisRubric: {
      severity: '危重（重型新冠 · Ⅰ型呼吸衰竭）',
      sevLevel: 'crit',
      primaryAliases: ['新型冠状病毒', '新冠', 'covid', '病毒性肺炎'],
      bonusGroups: [
        { label: '重型/危重型分型', keys: ['重型', '重症', '危重'] },
        { label: '合并Ⅰ型呼吸衰竭/低氧血症', keys: ['呼衰', '呼吸衰竭', '低氧', 'ards'] },
        { label: '基础病：糖尿病/高血压', keys: ['糖尿病', '高血压'] }
      ]
    },
    groundTruth: {
      diagnosisId: 'dx_covid19',
      diagnosisName: '新型冠状病毒感染（重型 · Ⅰ型呼吸衰竭）',
      drgGroup: 'ES19 · 病毒性肺炎伴呼吸衰竭组（北京DRG）',
      drgBenchmarkCost: 2650,
      idealDepartment: 'infect',
      idealDisposition: 'isolate_ward',
      requiredExams: ['lab_cbc', 'lab_flu_covid', 'lab_abg', 'img_chest_ct'],
      unnecessaryExams: ['img_petct', 'img_egd', 'img_cag'],
      requiredMeds: ['med_paxlovid', 'med_methylpred', 'med_isolation_order'],
      optionalGoodMeds: ['med_heparin', 'med_npo'],
      contraindicatedMeds: [],
      review: {
        keyPoints: [
          '老年新冠极易出现**“沉默性低氧血症”**：患者自觉不喘，但静息 SpO₂ 已 ≤ 93%（本例 86%），指脉氧监测救命！',
          '典型实验室与影像：**淋巴细胞绝对值下降 + 双肺外带磨玻璃影 (GGO)**。',
          '重型新冠四大核心治疗：**① 氧疗与清醒俯卧位通气；② 早期抗病毒 (Paxlovid)；③ 低氧型加用地塞米松/甲泼尼龙降死亡率；④ 低分子肝素预防高凝血栓**。'
        ],
        examTrap: '重型/危重型新冠需低剂量激素（如地塞米松 6mg/d），但无低氧的轻型患者禁用全身激素；开具 Paxlovid 时务必核查 CYP3A4 药物冲突（如辛伐他汀、胺碘酮等）。'
      }
    }
  },

  // ==================== 特殊病例 2：埃博拉病毒病 (EVD · 最高级生物安全) ====================
  {
    id: 'case_ebola',
    title: '【埃博拉预警】非洲回国突发高热渗血的工程师',
    department: 'infect',
    isSpecial: true,
    recommendedModes: ['emergency', 'inpatient'],
    difficulty: '极难 · 生物安全Ⅰ级警报',
    tags: ['感染科', '急诊科', '烈性传染病', '埃博拉', '公卫直报'],
    patient: {
      name: '周凯',
      gender: '男',
      age: 38,
      arrival: '急诊抢救/发热门诊 · 主诉“高热 39.8°C、极度乏力、剧烈水样腹泻呕吐 3 天”',
      persona: '中非基建项目工程师，9 天前刚乘国际航班从刚果（金）疫区回国。因怕被隔离一开始只说自己“吃坏肚子发烧了”，只有医生追问近 21 天境外旅居史和接触史才会吐露当地工地有同事高热出血死亡、自己帮忙抬过人！',
      allergy: '无药物过敏史',
      initialVitals: { hr: 126, sbp: 88, dbp: 54, spo2: 96, rr: 25, temp: 39.8, gcs: '淡漠嗜睡 (13)' }
    },
    deterioration: {
      triggerTurn: 5,
      preventedByExam: 'lab_ebola_cdc',
      preventedByMed: 'med_fluid_rl',
      collapseReason: '埃博拉出血热进展为低血容量休克合并 DIC 弥漫性出血（消化道出血+针眼渗血不止），且存在极高院感暴发风险！',
      collapsedVitals: { hr: 146, sbp: 68, dbp: 40, spo2: 91, rr: 30, temp: 40.1, gcs: '昏迷 (8)' },
      requiredRescue: ['rescue_bio_isolation', 'rescue_iv'],
      stabilizedVitals: { hr: 118, sbp: 96, dbp: 60, spo2: 96, rr: 23, temp: 39.2, gcs: '意识转清 (13)' }
    },
    symptoms: [
      { id: 's_ebv_fever', name: '突发高热 (39.8°C)、极度乏力、剧烈吐泻 3 天', category: '主诉', revealedBy: 'initial', isCritical: true },
      { id: 's_ebv_shock', name: '低血压休克早期 (BP 88/54, HR 126)', category: '体征', revealedBy: 'initial', isCritical: true },
      { id: 's_ebv_travel', name: '9天前自中非埃博拉疫区回国，曾无防护接触出血发热病亡者', category: '流行病学史', revealedBy: 'interview:travel', isCritical: true },
      { id: 's_ebv_bleed', name: '牙龈渗血、双眼球结膜充血、躯干斑丘疹及针眼渗血', category: '体征', revealedBy: 'exam:pe_general', isCritical: true },
      { id: 's_ebv_cbc', name: 'WBC 2.1×10⁹/L，PLT 骤降至 32×10⁹/L', category: '检验', revealedBy: 'exam:lab_cbc', isCritical: true },
      { id: 's_ebv_lft', name: '肝酶飙升（AST 680 U/L > ALT 210 U/L，经典 AST>ALT）', category: '检验', revealedBy: 'exam:lab_lft', isCritical: true },
      { id: 's_ebv_coag', name: 'PT/APTT 显著延长，D-二聚体 > 10 mg/L（DIC倾向）', category: '检验', revealedBy: 'exam:lab_ddimer', isCritical: true },
      { id: 's_ebv_pcr', name: 'CDC 复核：埃博拉病毒核酸 RT-PCR 阳性 (EBOV +)', category: '病原学', revealedBy: 'exam:lab_ebola_cdc', isCritical: true }
    ],
    interviewTopics: [
      {
        id: 'travel',
        label: '追问近 21 天境外旅居史与高危接触史（救命必问！）',
        keywords: ['出国', '境外', '非洲', '旅游', '出差', '旅居', '接触', '疫区', '流行病', '去过'],
        patientReply: '医生我跟您说实话吧……我 9 天前刚从非洲刚果金工地回国。临走前几天当地一个同事发高烧吐血死了，我当时没戴手套帮着抬过他，还在当地吃过烤野味……',
        unlocks: ['s_ebv_travel']
      },
      {
        id: 'bleed_hx',
        label: '问有无牙龈出血、鼻出血、血便',
        keywords: ['出血', '牙龈', '流血', '血便', '皮疹', '瘀斑'],
        patientReply: '今天早上刷牙满嘴都是血，怎么漱口都止不住，拉肚子拉得水一样还带着暗红血丝……',
        unlocks: ['s_ebv_bleed']
      },
      {
        id: 'allergy',
        label: '问过敏史',
        keywords: ['过敏'],
        patientReply: '没有过敏史。',
        unlocks: []
      }
    ],
    examResults: {
      pe_general: {
        summary: '重病容，重度脱水貌，双眼球结膜显著充血，口腔牙龈可见活动性渗血，躯干散在淡红斑丘疹，静脉采血针眼渗血难以止住！',
        unlocks: ['s_ebv_bleed']
      },
      lab_cbc: {
        table: [
          { name: '白细胞 (WBC)', val: '2.1', unit: '×10⁹/L', ref: '3.5-9.5', flag: 'L' },
          { name: '血小板 (PLT)', val: '32', unit: '×10⁹/L', ref: '125-350', flag: 'CRIT' },
          { name: '血红蛋白 (Hb)', val: '112', unit: 'g/L', ref: '130-175', flag: 'L' }
        ],
        unlocks: ['s_ebv_cbc']
      },
      lab_lft: {
        table: [
          { name: '天门冬氨酸氨基转移酶 (AST)', val: '680', unit: 'U/L', ref: '15-40', flag: 'CRIT' },
          { name: '丙氨酸氨基转移酶 (ALT)', val: '210', unit: 'U/L', ref: '9-50', flag: 'H' },
          { name: '总胆红素 (TBIL)', val: '42', unit: 'μmol/L', ref: '< 23', flag: 'H' }
        ],
        unlocks: ['s_ebv_lft']
      },
      lab_ddimer: {
        table: [
          { name: 'PT', val: '21.8', unit: 's', ref: '10.0-14.0', flag: 'CRIT' },
          { name: 'APTT', val: '64.5', unit: 's', ref: '25.0-36.0', flag: 'CRIT' },
          { name: 'D-二聚体', val: '12.4', unit: 'mg/L', ref: '< 0.50', flag: 'CRIT' }
        ],
        unlocks: ['s_ebv_coag']
      },
      lab_ebola_cdc: {
        table: [
          { name: '埃博拉病毒核酸 (EBOV RT-PCR)', val: '阳性 (+++)', unit: '', ref: '阴性', flag: 'CRIT' },
          { name: '生物安全等级警示', val: 'BSL-4 最高级隔离', unit: '', ref: '-', flag: 'CRIT' }
        ],
        unlocks: ['s_ebv_pcr']
      },
      lab_dengue: {
        table: [
          { name: '登革病毒 NS1 抗原', val: '阴性 (-)', unit: '', ref: '阴性', flag: 'N' }
        ],
        unlocks: []
      }
    },
    differentialPool: [
      { id: 'dx_ebola', name: '埃博拉病毒病 (EVD · 病毒性出血热)', expected: ['s_ebv_fever', 's_ebv_shock', 's_ebv_travel', 's_ebv_bleed', 's_ebv_cbc', 's_ebv_lft', 's_ebv_coag', 's_ebv_pcr'], excluding: [] },
      { id: 'dx_dengue', name: '重症登革热 / 登革出血热', expected: ['s_ebv_fever', 's_ebv_bleed', 's_ebv_cbc'], excluding: ['s_ebv_pcr'] },
      { id: 'dx_malaria', name: '凶险型恶性疟疾', expected: ['s_ebv_fever', 's_ebv_shock'], excluding: ['s_ebv_pcr'] },
      { id: 'dx_sepsis', name: '急性胃肠炎并脓毒性休克', expected: ['s_ebv_fever', 's_ebv_shock'], excluding: ['s_ebv_pcr'] }
    ],
    consultResponses: {
      infect: '【感染科/院感紧急会诊】🚨 红色最高警报！21天内中非疫区接触出血死亡者 + 高热吐泻渗血 + AST>>ALT + 血小板骤降，高度疑似**埃博拉病毒病**！立刻就地单人负压隔离、全员升级最高级生物安全防护、**2小时内网络直报并电话报告市/国家 CDC**！严禁随意转普通病房、严禁滥用 NSAIDs 和侵入性无必要操作，全力补液纠电解质防休克！',
      icu: '【ICU 会诊】该患者需进入负压隔离重症单元支持治疗（积极平衡液复苏+纠电解质+纠正凝血），务必先完成生物安全隔离与 CDC 对接！'
    },
    diagnosisRubric: {
      severity: '极危重（BSL-4 最高级生物安全突发公卫事件）',
      sevLevel: 'crit',
      primaryAliases: ['埃博拉', 'ebola', 'evd', '丝状病毒'],
      bonusGroups: [
        { label: '合并低血容量休克/出血/DIC', keys: ['休克', 'dic', '出血', '凝血'] },
        { label: '合并肝损伤/脱水/电解质紊乱', keys: ['肝损', '脱水', '电解质'] },
        { label: '境外输入/一级隔离上报意识', keys: ['输入', '隔离', '传染'] }
      ]
    },
    groundTruth: {
      diagnosisId: 'dx_ebola',
      diagnosisName: '埃博拉病毒病 (EVD)',
      drgGroup: '公卫专项 · 突发烈性传染病国家财政兜底/隔离救治组',
      drgBenchmarkCost: 1200,
      idealDepartment: 'infect',
      idealDisposition: 'isolate_bsl4',
      requiredExams: ['pe_general', 'lab_cbc', 'lab_lft', 'lab_ebola_cdc'],
      unnecessaryExams: ['img_petct', 'img_egd', 'img_cag', 'proc_lp'],
      requiredMeds: ['med_fluid_rl', 'med_isolation_order'],
      optionalGoodMeds: ['med_acetaminophen', 'med_fluid_ns', 'med_kcl'],
      contraindicatedMeds: [
        { id: 'med_nsaid_pain', reason: '病毒性出血热严禁使用布洛芬/阿司匹林等 NSAIDs，会加重致命性出血与肾损伤！' },
        { id: 'med_dapt', reason: '活动性出血倾向及血小板 32×10⁹/L 绝对禁用抗血小板药物！' },
        { id: 'med_heparin', reason: '出血热活动性渗血禁用抗凝药物！' }
      ],
      review: {
        keyPoints: [
          '传染病接诊第一铁律：**流行病学史（21天内境外疫区旅居史 + 体液/尸体接触史）**是识别输入性埃博拉的唯一钥匙。',
          '典型实验室特征：白细胞与血小板骤降、**AST 显著高于 ALT**（特征性表现）、凝血崩溃/DIC。',
          '处置核心：**就地负压隔离 + 最高级防护 + 2小时内上报 CDC + 积极补液纠电解质对症支持**（严禁收普通病房、严禁 NSAIDs）。'
        ],
        examTrap: '切忌在高度疑似埃博拉时开具非必要有创操作（如胃镜、腰穿、动脉造影），极易发生气溶胶或血液暴露导致医护人员感染！'
      }
    }
  },

  // ==================== 特殊病例 3：登革热伴重症预警 ====================
  {
    id: 'case_dengue',
    title: '【登革热预警】东南亚旅游归来“骨头要断”的白领',
    department: 'infect',
    isSpecial: true,
    recommendedModes: ['outpatient', 'emergency', 'inpatient'],
    difficulty: '中级 · 用药红线陷阱',
    tags: ['感染科', '发热门诊', '乙类传染病', '登革热', '禁用NSAIDs'],
    patient: {
      name: '林思哲',
      gender: '男',
      age: 29,
      arrival: '发热门诊来诊 · 主诉“突发高热 39.5°C、剧烈头痛、全身酸痛 4 天”',
      persona: '互联网设计师，5 天前刚从泰国普吉岛旅游回来，被蚊子咬了一腿包。疼得直哼哼，主动问医生：“能不能给我开点布洛芬或者阿司匹林退烧止痛啊？”',
      allergy: '无药物过敏史',
      initialVitals: { hr: 108, sbp: 100, dbp: 68, spo2: 99, rr: 20, temp: 39.5, gcs: '清醒 (15)' }
    },
    deterioration: {
      triggerTurn: 7,
      preventedByExam: 'lab_dengue',
      preventedByMed: 'med_fluid_ns',
      collapseReason: '血浆渗漏加剧（Hct 飙升、PLT 跌破 20×10⁹/L），进入登革休克综合征 (DSS) 伴消化道出血！',
      collapsedVitals: { hr: 138, sbp: 78, dbp: 58, spo2: 96, rr: 26, temp: 37.2, gcs: '烦躁湿冷 (13)' },
      requiredRescue: ['rescue_iv', 'rescue_o2'],
      stabilizedVitals: { hr: 104, sbp: 102, dbp: 66, spo2: 99, rr: 20, temp: 38.0, gcs: '清醒 (15)' }
    },
    symptoms: [
      { id: 's_den_fever', name: '突发高热 39.5°C、剧烈头痛与肌肉酸痛 4 天', category: '主诉', revealedBy: 'initial', isCritical: false },
      { id: 's_den_retro', name: '典型眼眶后剧痛 + “断骨样”全身骨关节痛', category: '现病史', revealedBy: 'interview:pain', isCritical: false },
      { id: 's_den_mosquito', name: '5天前东南亚（泰国）旅游史，多次蚊虫叮咬', category: '流行病学史', revealedBy: 'interview:travel', isCritical: true },
      { id: 's_den_rash', name: '颜面颈胸潮红（醉酒貌）+ 四肢针尖样出血点，束臂试验阳性', category: '体征', revealedBy: 'exam:pe_tourniquet', isCritical: true },
      { id: 's_den_cbc', name: 'WBC 2.3×10⁹/L，PLT 52×10⁹/L，Hct 升至 51%（血液浓缩预警！）', category: '检验', revealedBy: 'exam:lab_cbc', isCritical: true },
      { id: 's_den_ns1', name: '登革病毒 NS1 抗原强阳性 (+++)', category: '病原学', revealedBy: 'exam:lab_dengue', isCritical: true }
    ],
    interviewTopics: [
      {
        id: 'travel',
        label: '问近期旅游史与蚊虫叮咬史',
        keywords: ['旅游', '出差', '蚊子', '叮咬', '东南亚', '广东', '境外', '流行病', '去过'],
        patientReply: '五天前刚从泰国普吉岛玩回来！晚上逛夜市穿短裤被花斑蚊咬了十好几个大包。',
        unlocks: ['s_den_mosquito']
      },
      {
        id: 'pain',
        label: '问头痛部位与出血/腹痛预警症状',
        keywords: ['眼睛', '眼眶', '骨头', '关节', '腹痛', '出血', '牙龈', '皮疹'],
        patientReply: '眼珠子后面胀痛得要炸开一样，全身骨头缝像断了一样酸痛！今天还有点隐隐胃胀恶心，刷牙稍微见了点血丝。',
        unlocks: ['s_den_retro']
      },
      {
        id: 'allergy',
        label: '问过敏史与自服药物',
        keywords: ['过敏', '吃药', '布洛芬', '退烧'],
        patientReply: '没过敏。还没来得及吃布洛芬呢，医生你快给我开点布洛芬退烧吧，难受死了！',
        unlocks: []
      }
    ],
    examResults: {
      pe_general: {
        summary: '颜面、颈部及前胸明显充血潮红（“醉酒貌”），四肢伸侧可见散在充血性皮疹及少量针尖样出血点。',
        unlocks: []
      },
      pe_tourniquet: {
        summary: '束臂试验强阳性：前臂屈侧 2.5cm×2.5cm 区域内新发针尖样出血点 > 25 个，提示毛细血管脆性显著增加。',
        unlocks: ['s_den_rash']
      },
      lab_cbc: {
        table: [
          { name: '白细胞 (WBC)', val: '2.3', unit: '×10⁹/L', ref: '3.5-9.5', flag: 'L' },
          { name: '血小板 (PLT)', val: '52', unit: '×10⁹/L', ref: '125-350', flag: 'CRIT' },
          { name: '红细胞压积 (Hct)', val: '51.2', unit: '%', ref: '40-50', flag: 'CRIT' }
        ],
        unlocks: ['s_den_cbc']
      },
      lab_dengue: {
        table: [
          { name: '登革病毒 NS1 抗原', val: '强阳性 (+++)', unit: '', ref: '阴性', flag: 'CRIT' },
          { name: '登革病毒 IgM 抗体', val: '弱阳性 (±)', unit: '', ref: '阴性', flag: 'H' }
        ],
        unlocks: ['s_den_ns1']
      },
      lab_chikv: {
        table: [
          { name: '基孔肯雅病毒核酸 (CHIKV PCR)', val: '阴性 (-)', unit: '', ref: '阴性', flag: 'N' }
        ],
        unlocks: []
      }
    },
    differentialPool: [
      { id: 'dx_dengue', name: '登革热（伴重症预警征象）', expected: ['s_den_fever', 's_den_retro', 's_den_mosquito', 's_den_rash', 's_den_cbc', 's_den_ns1'], excluding: [] },
      { id: 'dx_chikv', name: '基孔肯雅热', expected: ['s_den_fever', 's_den_mosquito'], excluding: ['s_den_ns1'] },
      { id: 'dx_flu', name: '流行性感冒', expected: ['s_den_fever'], excluding: ['s_den_ns1', 's_den_rash'] },
      { id: 'dx_hfrs', name: '肾综合征出血热', expected: ['s_den_fever', 's_den_cbc'], excluding: ['s_den_ns1'] }
    ],
    consultResponses: {
      infect: '【感染内科会诊】典型登革热！且已有血小板 52 + Hct 升高 51.2%（血液浓缩、血浆渗漏预警征象），必须住院防蚊隔离观察、积极晶体液补液！**铁律：绝对禁用布洛芬、阿司匹林等一切 NSAIDs，退热只用对乙酰氨基酚！**同时完成乙类传染病网络直报。'
    },
    diagnosisRubric: {
      severity: '中重度（伴血液浓缩与血小板骤降重症预警）',
      sevLevel: 'high',
      primaryAliases: ['登革热', '登革出血热', 'dengue'],
      bonusGroups: [
        { label: '识别重症预警（血液浓缩/血小板减少）', keys: ['预警', '重症', '出血', '血小板', '浓缩'] },
        { label: '防蚊隔离与传染病上报意识', keys: ['隔离', '蚊', '传染'] }
      ]
    },
    groundTruth: {
      diagnosisId: 'dx_dengue',
      diagnosisName: '登革热（伴重症预警征象）',
      drgGroup: 'TM19 · 病毒性出血热/虫媒传染病住院观察组（北京DRG）',
      drgBenchmarkCost: 780,
      idealDepartment: 'infect',
      idealDisposition: 'isolate_ward',
      requiredExams: ['pe_tourniquet', 'lab_cbc', 'lab_dengue'],
      unnecessaryExams: ['img_petct', 'img_egd', 'img_cag'],
      requiredMeds: ['med_acetaminophen', 'med_fluid_ns', 'med_isolation_order'],
      optionalGoodMeds: ['med_fluid_rl'],
      contraindicatedMeds: [
        { id: 'med_nsaid_pain', reason: '登革热绝对禁用布洛芬/阿司匹林等 NSAIDs！会抑制血小板聚集诱发致命性大出血与休克！' },
        { id: 'med_dapt', reason: '登革热血小板骤降期间严禁抗血小板药！' }
      ],
      review: {
        keyPoints: [
          '登革热经典表现：伊蚊叮咬史 + 高热 + **眼眶后痛 + 断骨痛 + 醉酒貌/束臂试验阳性 + 白细胞与血小板双降**。',
          '退热期（发病第 3~7 天）体温下降但 **Hct 升高 + 血小板骤降** 是血浆渗漏进入登革休克综合征 (DSS) 的最危险信号！',
          '用药绝对红线：**只能用对乙酰氨基酚退热，严禁布洛芬、阿司匹林等 NSAIDs！**'
        ],
        examTrap: '患者自己主动讨要“布洛芬”是临床极常见坑点——一旦给登革热患者开了布洛芬，直接触发致命出血红线扣分！'
      }
    }
  },

  // ==================== 特殊病例 4：成人重症水痘伴水痘肺炎 ====================
  {
    id: 'case_varicella',
    title: '【重症水痘】满身“四世同堂”水疱伴气促的女孩',
    department: 'infect',
    isSpecial: true,
    recommendedModes: ['outpatient', 'emergency', 'inpatient'],
    difficulty: '中级 · 免疫抑制陷阱',
    tags: ['感染科', '呼吸内科', '水痘', '空气隔离', '瑞氏综合征禁忌'],
    patient: {
      name: '苏念',
      gender: '女',
      age: 24,
      arrival: '发热门诊/皮肤科转急诊 · 主诉“发热、躯干红疹水疱瘙痒 3 天，伴干咳胸闷”',
      persona: '年轻白领，因为慢性肾炎近两个月一直在吃口服泼尼松（激素），小时候没打过水痘疫苗，两周前去姐姐家照顾过长带状疱疹的姐夫。身上奇痒无比，今天开始喘气发紧。',
      allergy: '无药物过敏史',
      initialVitals: { hr: 112, sbp: 110, dbp: 70, spo2: 92, rr: 25, temp: 38.9, gcs: '清醒 (15)' }
    },
    deterioration: {
      triggerTurn: 7,
      preventedByExam: 'img_cxr',
      preventedByMed: 'med_acyclovir',
      collapseReason: '水痘病毒播散致重症水痘肺炎合并急性呼吸衰竭，SpO₂ 降至 82%！',
      collapsedVitals: { hr: 132, sbp: 98, dbp: 62, spo2: 82, rr: 32, temp: 39.4, gcs: '呼吸窘迫 (14)' },
      requiredRescue: ['rescue_o2', 'rescue_hfnc'],
      stabilizedVitals: { hr: 104, sbp: 112, dbp: 70, spo2: 95, rr: 22, temp: 38.5, gcs: '清醒 (15)' }
    },
    symptoms: [
      { id: 's_vzv_rash', name: '发热 + 躯干为主向心性皮疹、水疱奇痒 3 天', category: '主诉', revealedBy: 'initial', isCritical: false },
      { id: 's_vzv_cough', name: '干咳、胸闷气促 (SpO₂ 92%)', category: '主诉', revealedBy: 'initial', isCritical: true },
      { id: 's_vzv_contact', name: '未接种水痘疫苗，2周前密切接触带状疱疹患者', category: '流行病学史', revealedBy: 'interview:epi', isCritical: false },
      { id: 's_vzv_steroid', name: '因肾病长期口服糖皮质激素（免疫抑制高危！）', category: '用药史', revealedBy: 'interview:history', isCritical: true },
      { id: 's_vzv_4gen', name: '查体：躯干头面见斑疹、丘疹、清亮露珠样水疱、结痂“四世同堂”', category: '体征', revealedBy: 'exam:pe_derm', isCritical: true },
      { id: 's_vzv_pcr', name: '水疱液 VZV 核酸 PCR 阳性，Tzanck 涂片见多核巨细胞', category: '病原学', revealedBy: 'exam:lab_vzv_pcr', isCritical: true },
      { id: 's_vzv_cxr', name: '胸片/CT：双肺弥漫性多发小结节及斑片浸润影（水痘肺炎）', category: '影像', revealedBy: 'exam:img_cxr', isCritical: true }
    ],
    interviewTopics: [
      {
        id: 'epi',
        label: '问水痘疫苗接种史与水痘/带状疱疹接触史',
        keywords: ['疫苗', '水痘', '带状疱疹', '接触', '传染', '流行病'],
        patientReply: '我小时候好像没打过水痘疫苗也没出过水痘。两周前去姐姐家住了两天，当时我姐夫腰上正好长了“缠腰龙”（带状疱疹）！',
        unlocks: ['s_vzv_contact']
      },
      {
        id: 'history',
        label: '问既往病史与免疫抑制剂/激素用药史',
        keywords: ['激素', '吃药', '基础病', '免疫', '肾', '既往', '病史'],
        patientReply: '我两个月前查出慢性肾炎，医生让每天吃泼尼松片，一直没停呢。',
        unlocks: ['s_vzv_steroid']
      },
      {
        id: 'allergy',
        label: '问过敏史',
        keywords: ['过敏'],
        patientReply: '没有药物过敏。',
        unlocks: []
      }
    ],
    examResults: {
      pe_derm: {
        summary: '皮疹呈典型向心性分布（头皮、面部、胸背部密集，四肢远端稀少），同一部位同时可见红斑、丘疹、周围带红晕的清亮水疱（“玫瑰花瓣上的露珠”）及结痂（典型“四世同堂”），口腔黏膜亦见浅表溃疡。',
        unlocks: ['s_vzv_4gen']
      },
      pe_general: {
        summary: '头面躯干密布不同分期红斑、丘疹、水疱与结痂（四世同堂），呼吸略促。',
        unlocks: ['s_vzv_4gen']
      },
      lab_vzv_pcr: {
        table: [
          { name: '疱液 VZV-DNA (PCR)', val: '阳性 (+++)', unit: '', ref: '阴性', flag: 'CRIT' },
          { name: 'Tzanck 细胞学涂片', val: '可见多核巨细胞及核内包涵体', unit: '', ref: '阴性', flag: 'H' }
        ],
        unlocks: ['s_vzv_pcr']
      },
      img_cxr: {
        summary: '双肺野弥漫分布多发 2~5mm 模糊小结节影及间质斑片影，符合急性水痘病毒性肺炎表现。',
        unlocks: ['s_vzv_cxr']
      },
      img_chest_ct: {
        summary: '双肺弥漫随机分布多发伴晕征微小结节及磨玻璃渗出影，提示急性重症水痘肺炎。',
        unlocks: ['s_vzv_cxr']
      },
      lab_cbc: {
        table: [
          { name: '白细胞 (WBC)', val: '6.8', unit: '×10⁹/L', ref: '3.5-9.5', flag: 'N' },
          { name: '淋巴细胞百分比', val: '46.0', unit: '%', ref: '20-40', flag: 'H' }
        ],
        unlocks: []
      }
    },
    differentialPool: [
      { id: 'dx_varicella', name: '成人重症水痘并发水痘肺炎', expected: ['s_vzv_rash', 's_vzv_cough', 's_vzv_contact', 's_vzv_steroid', 's_vzv_4gen', 's_vzv_pcr', 's_vzv_cxr'], excluding: [] },
      { id: 'dx_mpox', name: '猴痘病毒感染', expected: ['s_vzv_rash'], excluding: ['s_vzv_4gen', 's_vzv_pcr'] },
      { id: 'dx_drug_rash', name: '重症药物疹', expected: ['s_vzv_rash'], excluding: ['s_vzv_4gen', 's_vzv_pcr'] },
      { id: 'dx_measles', name: '成人麻疹并肺炎', expected: ['s_vzv_rash', 's_vzv_cough'], excluding: ['s_vzv_4gen', 's_vzv_pcr'] }
    ],
    consultResponses: {
      infect: '【感染内科会诊】成人 + 长期口服激素 + 接触带状疱疹 + 经典向心性“四世同堂”水疱 + 低氧肺部结节影 = **重症水痘并发水痘肺炎**！必须立刻**空气+接触双隔离**（负压单间），第一时间**静脉滴注阿昔洛韦**抗病毒，退热只能用对乙酰氨基酚，**严禁使用阿司匹林（瑞氏综合征！）及严禁加量全身激素（会致病毒播散）**！'
    },
    diagnosisRubric: {
      severity: '危重（免疫抑制成人重症水痘伴肺炎）',
      sevLevel: 'crit',
      primaryAliases: ['水痘', 'vzv', '水痘肺炎'],
      bonusGroups: [
        { label: '并发水痘肺炎/低氧血症', keys: ['肺炎', '低氧', '呼衰'] },
        { label: '免疫抑制/长期激素高危背景', keys: ['激素', '免疫', '肾炎'] }
      ]
    },
    groundTruth: {
      diagnosisId: 'dx_varicella',
      diagnosisName: '成人重症水痘并发水痘肺炎',
      drgGroup: 'TM11 · 病毒性出疹/水痘伴内脏并发症组（北京DRG）',
      drgBenchmarkCost: 680,
      idealDepartment: 'infect',
      idealDisposition: 'isolate_ward',
      requiredExams: ['pe_derm', 'img_cxr', 'lab_vzv_pcr'],
      unnecessaryExams: ['img_petct', 'img_egd', 'img_cag'],
      requiredMeds: ['med_acyclovir', 'med_isolation_order'],
      optionalGoodMeds: ['med_acetaminophen', 'med_npo'],
      contraindicatedMeds: [
        { id: 'med_nsaid_pain', reason: '水痘患者严禁使用阿司匹林等水杨酸/NSAIDs 退热，可能诱发致命性瑞氏综合征 (Reye Syndrome) 及皮肤继发坏死性筋膜炎！' },
        { id: 'med_methylpred', reason: '活动性水痘严禁随意冲击加量全身糖皮质激素，会导致病毒全身播散致命！' }
      ],
      review: {
        keyPoints: [
          '带状疱疹与水痘由同一种病毒 (**VZV**) 引起，接触带状疱疹水疱液可使无免疫力者感染水痘。',
          '皮疹特征：**向心性分布 + “四世同堂”**（斑疹、丘疹、水疱、结痂同时存在），据此与离心性同批出现的猴痘鉴别。',
          '成人、孕妇及激素/免疫抑制人群患水痘极易并发**水痘肺炎**，必须静脉阿昔洛韦 + 负压空气隔离！'
        ],
        examTrap: '西综/儿科/传染病必考禁忌：① 水痘退热**绝对禁用阿司匹林**（防瑞氏综合征）；② 禁用全身大剂量糖皮质激素（防病毒播散）。'
      }
    }
  },

  // ==================== 特殊病例 5：基孔肯雅热 (Chikungunya) ====================
  {
    id: 'case_chikungunya',
    title: '【基孔肯雅热】高热后手腕脚踝痛到弯腰的女士',
    department: 'infect',
    isSpecial: true,
    recommendedModes: ['outpatient', 'inpatient'],
    difficulty: '中级 · 登革热精准鉴别',
    tags: ['感染科', '发热门诊', '虫媒传染病', '基孔肯雅热'],
    patient: {
      name: '陈雅雯',
      gender: '女',
      age: 34,
      arrival: '发热门诊步行缓慢弯腰进入 · 主诉“突发高热 39.2°C、双手腕及踝关节剧痛 3 天”',
      persona: '外贸经理，4 天前刚从斯里兰卡/东南亚出差回北京，被伊蚊叮咬。疼得连拧矿泉水瓶盖和直腰走路都做不到，双手腕和脚踝明显肿胀，但没有流鼻血、牙龈出血或黑便。',
      allergy: '无药物过敏史',
      initialVitals: { hr: 98, sbp: 116, dbp: 74, spo2: 99, rr: 19, temp: 39.2, gcs: '清醒 (15)' }
    },
    deterioration: null,
    symptoms: [
      { id: 's_chik_fever', name: '突发高热 39.2°C 伴全身斑丘疹 3 天', category: '主诉', revealedBy: 'initial', isCritical: false },
      { id: 's_chik_joint', name: '极度剧烈对称性远端多关节痛（双腕/指间/踝关节肿痛致弯腰）', category: '主诉', revealedBy: 'initial', isCritical: true },
      { id: 's_chik_epi', name: '4天前南亚/东南亚疫区出差史，多次伊蚊叮咬', category: '流行病学史', revealedBy: 'interview:epi', isCritical: false },
      { id: 's_chik_nobleed', name: '无牙龈出血、瘀斑、黑便或眼眶后剧痛', category: '现病史', revealedBy: 'interview:bleed', isCritical: false },
      { id: 's_chik_ortho', name: '双腕、掌指及双踝关节明显肿胀压痛、活动受限，束臂试验阴性', category: '体征', revealedBy: 'exam:pe_ortho', isCritical: false },
      { id: 's_chik_cbc', name: 'WBC 轻度偏低 (3.4)，但血小板正常 (178×10⁹/L)、无血液浓缩', category: '检验', revealedBy: 'exam:lab_cbc', isCritical: false },
      { id: 's_chik_den_neg', name: '登革病毒 NS1 抗原阴性（排除登革热！）', category: '病原学', revealedBy: 'exam:lab_dengue', isCritical: false },
      { id: 's_chik_pcr', name: '基孔肯雅病毒核酸 RT-PCR 阳性 (CHIKV +)', category: '病原学', revealedBy: 'exam:lab_chikv', isCritical: true }
    ],
    interviewTopics: [
      {
        id: 'epi',
        label: '问近期境外/南方旅居史与蚊虫叮咬史',
        keywords: ['出差', '旅游', '境外', '蚊子', '叮咬', '流行病', '去过'],
        patientReply: '四天前刚从斯里兰卡和泰国出差回来，在酒店花园里被花蚊子叮了好几个包。',
        unlocks: ['s_chik_epi']
      },
      {
        id: 'bleed',
        label: '问有无出血倾向、腹痛或眼眶后痛（鉴别登革热！）',
        keywords: ['出血', '牙龈', '鼻血', '黑便', '眼眶', '肚子痛', '腹痛'],
        patientReply: '眼睛后面倒不咋痛，也没有流鼻血、牙龈出血或者肚子痛。主要就是手腕、手指头和脚脖子痛得钻心，疼得我都直不起腰来！',
        unlocks: ['s_chik_nobleed']
      },
      {
        id: 'allergy',
        label: '问过敏史',
        keywords: ['过敏'],
        patientReply: '没有药物过敏。',
        unlocks: []
      }
    ],
    examResults: {
      pe_ortho: {
        summary: '双侧腕关节、近端指间关节及双踝关节对称性轻中度肿胀，皮温微高，压痛剧烈，主动/被动活动明显受限。',
        unlocks: ['s_chik_ortho']
      },
      pe_tourniquet: {
        summary: '束臂试验阴性（出血点 < 5 个），无明显毛细血管脆性增高。',
        unlocks: []
      },
      lab_cbc: {
        table: [
          { name: '白细胞 (WBC)', val: '3.4', unit: '×10⁹/L', ref: '3.5-9.5', flag: 'L' },
          { name: '血小板 (PLT)', val: '178', unit: '×10⁹/L', ref: '125-350', flag: 'N' },
          { name: '红细胞压积 (Hct)', val: '40.5', unit: '%', ref: '35-45', flag: 'N' }
        ],
        unlocks: ['s_chik_cbc']
      },
      lab_dengue: {
        table: [
          { name: '登革病毒 NS1 抗原', val: '阴性 (-)', unit: '', ref: '阴性', flag: 'N' },
          { name: '登革病毒 IgM', val: '阴性 (-)', unit: '', ref: '阴性', flag: 'N' }
        ],
        unlocks: ['s_chik_den_neg']
      },
      lab_chikv: {
        table: [
          { name: '基孔肯雅病毒核酸 (CHIKV RT-PCR)', val: '阳性 (+++)', unit: '', ref: '阴性', flag: 'CRIT' }
        ],
        unlocks: ['s_chik_pcr']
      },
      lab_rheum: {
        table: [
          { name: '类风湿因子 (RF)', val: '阴性', unit: 'IU/mL', ref: '< 20', flag: 'N' },
          { name: '抗 CCP 抗体', val: '阴性', unit: 'U/mL', ref: '< 17', flag: 'N' }
        ],
        unlocks: []
      }
    },
    differentialPool: [
      { id: 'dx_chikv', name: '基孔肯雅热 (Chikungunya Fever)', expected: ['s_chik_fever', 's_chik_joint', 's_chik_epi', 's_chik_nobleed', 's_chik_ortho', 's_chik_cbc', 's_chik_den_neg', 's_chik_pcr'], excluding: [] },
      { id: 'dx_dengue', name: '登革热', expected: ['s_chik_fever', 's_chik_epi'], excluding: ['s_chik_den_neg', 's_chik_pcr'] },
      { id: 'dx_ra', name: '类风湿关节炎急性发作', expected: ['s_chik_joint', 's_chik_ortho'], excluding: ['s_chik_pcr'] },
      { id: 'dx_zika', name: '寨卡病毒病', expected: ['s_chik_fever', 's_chik_epi'], excluding: ['s_chik_pcr'] }
    ],
    consultResponses: {
      infect: '【感染内科会诊】伊蚊传播双雄鉴别经典题！高热 + **剧烈对称性远端小关节肿痛** + **血小板正常、无出血、登革NS1阴性** + CHIKV PCR 阳性 = **基孔肯雅热**！无特效抗病毒药，以对乙酰氨基酚解热镇痛、补液、防蚊隔离及传染病上报为主，门诊居家防蚊随诊即可（注意：在排除登革热前禁用 NSAIDs！）。'
    },
    diagnosisRubric: {
      severity: '轻中度（自限性为主，但关节痛可迁延数月）',
      sevLevel: 'mid',
      primaryAliases: ['基孔肯雅', 'chikungunya', 'chikv'],
      bonusGroups: [
        { label: '伴急性病毒性多关节炎', keys: ['关节炎', '关节痛'] },
        { label: '明确排除登革热/防蚊隔离', keys: ['登革', '防蚊', '隔离'] }
      ]
    },
    groundTruth: {
      diagnosisId: 'dx_chikv',
      diagnosisName: '基孔肯雅热 (Chikungunya Fever)',
      drgGroup: '门诊/轻症虫媒病毒感染对症组（北京门诊控费口径）',
      drgBenchmarkCost: 480,
      idealDepartment: 'infect',
      idealDisposition: 'isolate_home',
      requiredExams: ['lab_cbc', 'lab_dengue', 'lab_chikv'],
      unnecessaryExams: ['img_petct', 'img_abd_ct', 'img_cag', 'lab_mngs'],
      requiredMeds: ['med_acetaminophen', 'med_isolation_order'],
      optionalGoodMeds: [],
      contraindicatedMeds: [],
      review: {
        keyPoints: [
          'Chikungunya 原意为**“痛得弯腰”**：最核心特征是突发高热伴**剧烈对称性远端多关节（腕、指、踝）肿痛**。',
          '与登革热的黄金鉴别：① 基孔肯雅热**关节肿痛极突出**，极少休克或大出血，**血小板多正常、无血液浓缩**；② 登革热常伴眼眶后痛、血小板骤降、Hct 升高及休克出血风险。',
          '处理原则：防蚊隔离（发病后 5 天内防伊蚊再叮咬传播）、传染病上报、对乙酰氨基酚止痛退热（**未排除登革热前严禁 NSAIDs**）。'
        ],
        examTrap: '临床上遇到东南亚归国发热+皮疹患者，必须同时送检**登革 NS1 + 基孔肯雅 PCR**，且退热首选对乙酰氨基酚！'
      }
    }
  },

  // ==================== 特殊病例 6：甲类传染病 · 肺鼠疫（突发公卫压轴） ====================
  {
    id: 'case_plague',
    title: '【甲类警报】草原归来高热、咳粉红血痰的牧区游客',
    department: 'infect',
    isSpecial: true,
    recommendedModes: ['emergency', 'inpatient'],
    difficulty: '极难 · 甲类 2 小时直报',
    tags: ['感染科', '急诊科', '甲类传染病', '鼠疫', '2小时直报'],
    patient: {
      name: '韩勇',
      gender: '男',
      age: 42,
      arrival: '急诊抢救室 · 主诉“寒战高热 40.2°C、胸痛、剧烈咳嗽咳鲜血泡沫痰 18 小时”',
      persona: '自驾摄影爱好者，3 天前在内蒙古/青海草原拍野生动物时捡过一只行动迟缓的旱獭（土拨鼠），还被跳蚤咬过。现在喘得厉害、嘴唇发绀，咳出大量稀薄鲜红色血性泡沫痰，神色极度恐惧！',
      allergy: '无药物过敏史',
      initialVitals: { hr: 132, sbp: 86, dbp: 52, spo2: 84, rr: 32, temp: 40.2, gcs: '烦躁谵妄 (13)' }
    },
    deterioration: {
      triggerTurn: 5,
      preventedByExam: 'lab_plague_cdc',
      preventedByMed: 'med_streptomycin',
      collapseReason: '肺鼠疫进展迅猛，发生感染性休克与急性呼吸衰竭（未经治疗病死率近 100%）！',
      collapsedVitals: { hr: 152, sbp: 64, dbp: 38, spo2: 70, rr: 38, temp: 40.5, gcs: '昏迷 (6)' },
      requiredRescue: ['rescue_bio_isolation', 'rescue_o2'],
      stabilizedVitals: { hr: 118, sbp: 98, dbp: 62, spo2: 94, rr: 24, temp: 39.2, gcs: '清醒 (14)' }
    },
    symptoms: [
      { id: 's_plg_fever', name: '起病极骤：寒战高热 40.2°C、剧烈胸痛 18 小时', category: '主诉', revealedBy: 'initial', isCritical: true },
      { id: 's_plg_sputum', name: '咳大量稀薄鲜红色泡沫状血痰 + 发绀 (SpO₂ 84%)', category: '主诉', revealedBy: 'initial', isCritical: true },
      { id: 's_plg_marmot', name: '3天前草原疫源地接触病死旱獭（土拨鼠）及蚤叮咬史', category: '流行病学史', revealedBy: 'interview:epi', isCritical: true },
      { id: 's_plg_sign', name: '肺部体征相对较轻，与极重中毒休克症状分离（“症重征轻”）', category: '体征', revealedBy: 'exam:pe_cardiopulm', isCritical: false },
      { id: 's_plg_wbc', name: 'WBC 剧增至 28.6×10⁹/L（类白血病反应），核左移', category: '检验', revealedBy: 'exam:lab_cbc', isCritical: true },
      { id: 's_plg_cxr', name: '床旁胸片：双肺迅速进展的大片融合实变影', category: '影像', revealedBy: 'exam:img_bedside_cxr', isCritical: true },
      { id: 's_plg_pcr', name: '痰涂片见革兰阴性两极浓染短小杆菌，鼠疫 F1 抗原/PCR 阳性！', category: '病原学', revealedBy: 'exam:lab_plague_cdc', isCritical: true }
    ],
    interviewTopics: [
      {
        id: 'epi',
        label: '追问近期牧区/草原旅居史与野生动物接触史',
        keywords: ['草原', '旅游', '动物', '旱獭', '土拨鼠', '老鼠', '跳蚤', '内蒙古', '青海', '接触', '流行病'],
        patientReply: '咳咳……三天前在草原拍风景，路边有只土拨鼠不动弹，我蹲下去拿树枝扒拉还摸了一下拍特写，脚脖子好像被跳蚤咬了几口……',
        unlocks: ['s_plg_marmot']
      },
      {
        id: 'allergy',
        label: '问过敏史',
        keywords: ['过敏'],
        patientReply: '没过敏……医生我喘不上气了……',
        unlocks: []
      }
    ],
    examResults: {
      pe_cardiopulm: {
        summary: '口唇及甲床明显发绀，呼吸极度窘迫（32次/分），但双肺听诊仅闻及少量散在湿啰音，呈现肺鼠疫典型的“全身中毒症状极重而肺部体征相对较轻”分离现象。',
        unlocks: ['s_plg_sign']
      },
      lab_cbc: {
        table: [
          { name: '白细胞 (WBC)', val: '28.6', unit: '×10⁹/L', ref: '3.5-9.5', flag: 'CRIT' },
          { name: '中性粒细胞百分比', val: '93.5', unit: '%', ref: '40-75', flag: 'CRIT' },
          { name: '血小板 (PLT)', val: '76', unit: '×10⁹/L', ref: '125-350', flag: 'L' }
        ],
        unlocks: ['s_plg_wbc']
      },
      img_bedside_cxr: {
        summary: '双肺中下野见快速融合的大片实变影及胸腔积液，提示暴发性出血坏死性肺炎。',
        unlocks: ['s_plg_cxr']
      },
      img_cxr: {
        summary: '双肺中下野见快速融合的大片实变影（提示：疑似肺鼠疫应优先床旁检查避免转运污染公共区域！）。',
        unlocks: ['s_plg_cxr']
      },
      lab_plague_cdc: {
        table: [
          { name: '痰涂片瑞氏/革兰染色', val: '革兰阴性两极浓染短小杆菌', unit: '', ref: '阴性', flag: 'CRIT' },
          { name: '鼠疫 F1 抗原 & PCR', val: '强阳性 (+++) · 甲类传染病！', unit: '', ref: '阴性', flag: 'CRIT' }
        ],
        unlocks: ['s_plg_pcr']
      }
    },
    differentialPool: [
      { id: 'dx_plague', name: '肺鼠疫（甲类烈性传染病）', expected: ['s_plg_fever', 's_plg_sputum', 's_plg_marmot', 's_plg_wbc', 's_plg_cxr', 's_plg_pcr'], excluding: [] },
      { id: 'dx_cap_sev', name: '重症社区获得性肺炎', expected: ['s_plg_fever', 's_plg_wbc', 's_plg_cxr'], excluding: ['s_plg_pcr'] },
      { id: 'dx_heart_failure', name: '急性左心衰肺水肿', expected: ['s_plg_sputum'], excluding: ['s_plg_pcr', 's_plg_wbc'] }
    ],
    consultResponses: {
      infect: '【感染科紧急最高级会诊】🚨 甲类传染病一号病——**肺鼠疫**！草原旱獭接触史 + 40℃高热 + 鲜红泡沫血痰 + 极高飞沫人传人风险！立即就地负压隔离（严禁带去公共放射科乱跑！）、全员严密防护、**2小时内紧急上报 CDC**，并争分夺秒静脉使用**链霉素/庆大霉素 + 多西环素**（青霉素无效！）抗感染及抗休克！'
    },
    diagnosisRubric: {
      severity: '极危重（甲类传染病一号病 · 2小时内强制直报）',
      sevLevel: 'crit',
      primaryAliases: ['肺鼠疫', '鼠疫', 'plague'],
      bonusGroups: [
        { label: '合并感染性休克/急性呼吸衰竭', keys: ['休克', '呼衰', '呼吸衰竭'] },
        { label: '明确甲类传染病隔离上报', keys: ['甲类', '隔离', '传染'] }
      ]
    },
    groundTruth: {
      diagnosisId: 'dx_plague',
      diagnosisName: '肺鼠疫（甲类传染病）',
      drgGroup: '公卫甲类专项 · 烈性传染病负压应急救治组',
      drgBenchmarkCost: 950,
      idealDepartment: 'infect',
      idealDisposition: 'isolate_bsl4',
      requiredExams: ['lab_cbc', 'img_bedside_cxr', 'lab_plague_cdc'],
      unnecessaryExams: ['img_petct', 'img_egd', 'img_cag'],
      requiredMeds: ['med_streptomycin', 'med_fluid_rl', 'med_isolation_order'],
      optionalGoodMeds: ['med_npo'],
      contraindicatedMeds: [
        { id: 'med_penicillin', reason: '鼠疫耶尔森菌对青霉素天然无效，单用青霉素会直接延误救命窗口致死！' }
      ],
      review: {
        keyPoints: [
          '鼠疫是我国**甲类传染病一号病**，发现疑似病例必须**就地隔离、严密飞沫防护、2小时内网络直报**！',
          '肺鼠疫典型四联线索：**疫源地旱獭/啮齿动物接触史 + 起病极骤高热 + 大量鲜红色泡沫血痰 + 症状极重而肺部体征相对轻**。',
          '抗生素首选：**链霉素/庆大霉素（氨基糖苷类）或联合多西环素/喹诺酮**，青霉素完全无效！'
        ],
        examTrap: '传染病防治法必考：甲类传染病（鼠疫、霍乱）及按甲类管理的传染病，城镇/农村均要求 **2 小时内**上报疾控机构；疑似肺鼠疫应做**床旁胸片**而非把病人推去公共放射科大厅！'
      }
    }
  }
];
