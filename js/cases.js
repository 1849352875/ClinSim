window.ClinSim = window.ClinSim || {};

window.ClinSim.DEFAULT_CASES = [
  // ==================== 病例 1：急性下壁心肌梗死（伪装成胃痛） ====================
  {
    id: 'case_stemi_inf',
    title: '“胃痛”伴大汗的退休大爷',
    department: 'er',
    difficulty: '中级 · 经典陷阱',
    tags: ['急诊科', '心内科', '西综高频', '易误诊'],
    patient: {
      name: '张建国',
      gender: '男',
      age: 64,
      arrival: '急诊步行搀扶来诊 · 主诉“上腹隐痛、恶心 2 小时”',
      persona: '退休工人，脾气有点犟，一直觉得自己是老胃病犯了，想开点胃药赶紧回家，不主动提胸闷、出冷汗和基础病，除非医生追问。',
      allergy: '无明确药物过敏史',
      initialVitals: { hr: 56, sbp: 98, dbp: 62, spo2: 96, rr: 20, temp: 36.6, gcs: '清醒 (15)' }
    },
    deterioration: {
      triggerTurn: 6,
      preventedByExam: 'img_ecg',
      preventedByMed: 'med_dapt',
      collapseReason: '急性下壁心肌梗死进展，突发心室颤动（室颤），意识丧失、血压测不出！',
      collapsedVitals: { hr: 0, sbp: 0, dbp: 0, spo2: 78, rr: 4, temp: 36.4, gcs: '昏迷 (3)' },
      requiredRescue: ['rescue_defib', 'rescue_o2'],
      stabilizedVitals: { hr: 68, sbp: 102, dbp: 65, spo2: 97, rr: 18, temp: 36.5, gcs: '模糊转清 (13)' }
    },
    symptoms: [
      { id: 's_epigastric', name: '上腹部持续闷痛 2 小时', category: '主诉', revealedBy: 'initial', isCritical: false },
      { id: 's_nausea', name: '恶心、欲呕（无吐血）', category: '主诉', revealedBy: 'initial', isCritical: false },
      { id: 's_sweat', name: '伴大汗淋漓、濒死感', category: '现病史', revealedBy: 'interview:associated', isCritical: true },
      { id: 's_radiate', name: '疼痛呈压榨感并向左肩/胸骨后放射', category: '现病史', revealedBy: 'interview:pain_detail', isCritical: true },
      { id: 's_htn_dm', name: '高血压10年、吸烟30年、服药不规律', category: '既往史', revealedBy: 'interview:history', isCritical: false },
      { id: 's_allergy_none', name: '无明确药物过敏史', category: '过敏史', revealedBy: 'interview:allergy', isCritical: false },
      { id: 's_abd_soft', name: '全腹软，无明显压痛反跳痛', category: '体征', revealedBy: 'exam:pe_abdomen', isCritical: false },
      { id: 's_brady', name: '心率偏慢 (56次/分)，血压偏低 (98/62)', category: '体征', revealedBy: 'exam:pe_cardiopulm', isCritical: true },
      { id: 's_ecg_stemi', name: 'ECG：II、III、aVF 导联 ST 段弓背向上抬高', category: '影像/功能', revealedBy: 'exam:img_ecg', isCritical: true },
      { id: 's_ctni_high', name: 'hs-cTnI 显著升高 (2.85 ng/mL)', category: '检验', revealedBy: 'exam:lab_cardiac', isCritical: true }
    ],
    interviewTopics: [
      {
        id: 'pain_detail',
        label: '问疼痛性质与放射部位',
        keywords: ['怎么痛', '性质', '放射', '胸痛', '胸闷', '肩膀', '后背', '压榨', '绞痛', '疼'],
        patientReply: '哎呀说不上来，就是胃上面这块发沉、发紧，像压了块石头似的……对了，刚才左边肩膀和胸口后面也跟着隐隐发酸。',
        unlocks: ['s_radiate']
      },
      {
        id: 'associated',
        label: '问伴随症状（出汗/心悸/气短）',
        keywords: ['出汗', '冷汗', '大汗', '心慌', '气短', '头晕', '伴随', '还有什么', '不舒服'],
        patientReply: '出了一身透湿的冷汗！刚才在走廊里站着都有点发慌、喘不上气，心里特别发毛，总觉得要出事似的。',
        unlocks: ['s_sweat']
      },
      {
        id: 'history',
        label: '问既往史与吸烟饮酒史',
        keywords: ['既往', '高血压', '糖尿病', '心脏', '胃病', '抽烟', '吸烟', '吃药', '基础病', '病史'],
        patientReply: '年轻时候有点浅表性胃炎。高血压查出来十来年了，嫌麻烦经常忘吃降压药。烟嘛……抽了三十年，一天一包半。',
        unlocks: ['s_htn_dm']
      },
      {
        id: 'allergy',
        label: '问药物与食物过敏史',
        keywords: ['过敏', '青霉素', '阿司匹林'],
        patientReply: '过敏？没听说过，平时打针吃药都没过敏过。',
        unlocks: ['s_allergy_none']
      },
      {
        id: 'diet',
        label: '问近期饮食与大便情况',
        keywords: ['吃', '饮食', '大便', '黑便', '拉肚子', '腹泻', '发烧'],
        patientReply: '晚饭就吃了碗面条，平时也不咋喝酒。大便正常的，不黑也不拉稀，也没发烧。',
        unlocks: []
      }
    ],
    examResults: {
      pe_cardiopulm: {
        summary: '心率 56 次/分，心律尚齐，心音略低钝，未闻及明显病理性杂音；双肺呼吸音清，未闻及干湿啰音。BP 98/62 mmHg。',
        unlocks: ['s_brady']
      },
      pe_abdomen: {
        summary: '腹平坦，全腹柔软，剑突下及上腹部无明显固定压痛，无反跳痛及肌紧张，Murphy征阴性，肠鸣音正常。',
        unlocks: ['s_abd_soft']
      },
      pe_general: {
        summary: '面色略苍白，额头及胸前见明显湿冷大汗，无贫血貌及黄染。',
        unlocks: ['s_sweat']
      },
      img_ecg: {
        summary: '窦性心动过缓（56 bpm）；II、III、aVF 导联 ST 段弓背向上抬高 0.3~0.4 mV，伴 I、aVL 导联对应性 ST 段压低；提示：急性下壁 ST 段抬高型心肌梗死（STEMI）。建议立即加做 18 导联心电图排查右室梗死！',
        unlocks: ['s_ecg_stemi']
      },
      img_ecg18: {
        summary: '18导联心电图：II、III、aVF 导联 ST 段显著抬高，且右室导联 V3R、V4R ST 段抬高 0.15 mV！确诊：急性下壁合并右心室心肌梗死（严禁使用硝酸甘油等扩血管药降前负荷！）。',
        unlocks: ['s_ecg_stemi']
      },
      img_echo: {
        summary: '床旁心脏彩超：左室下壁及右室游离壁节段性室壁运动减低，LVEF 48%，心包无积液，主动脉根部内径正常。',
        unlocks: []
      },
      img_aorta_cta: {
        summary: '胸腹主动脉未见内膜片及假腔形成，排除急性主动脉夹层。',
        unlocks: []
      },
      lab_cardiac: {
        table: [
          { name: '高敏肌钙蛋白 I (hs-cTnI)', val: '2.85', unit: 'ng/mL', ref: '< 0.04', flag: 'CRIT' },
          { name: '肌酸激酶同工酶 (CK-MB)', val: '42.6', unit: 'ng/mL', ref: '< 5.0', flag: 'H' },
          { name: '肌红蛋白 (Myo)', val: '310', unit: 'ng/mL', ref: '< 70', flag: 'H' }
        ],
        unlocks: ['s_ctni_high']
      },
      lab_cbc: {
        table: [
          { name: '白细胞 (WBC)', val: '10.8', unit: '×10⁹/L', ref: '3.5-9.5', flag: 'H' },
          { name: '血红蛋白 (Hb)', val: '142', unit: 'g/L', ref: '130-175', flag: 'N' },
          { name: '血小板 (PLT)', val: '215', unit: '×10⁹/L', ref: '125-350', flag: 'N' }
        ],
        unlocks: []
      },
      lab_amylase: {
        table: [
          { name: '血淀粉酶', val: '62', unit: 'U/L', ref: '35-135', flag: 'N' },
          { name: '血脂肪酶', val: '38', unit: 'U/L', ref: '< 60', flag: 'N' }
        ],
        unlocks: []
      }
    },
    differentialPool: [
      { id: 'dx_stemi_inf', name: '急性下壁心肌梗死 (STEMI)', expected: ['s_epigastric', 's_nausea', 's_sweat', 's_radiate', 's_htn_dm', 's_brady', 's_ecg_stemi', 's_ctni_high'], excluding: [] },
      { id: 'dx_gastritis', name: '急性胃炎 / 消化性溃疡', expected: ['s_epigastric', 's_nausea'], excluding: ['s_ecg_stemi', 's_ctni_high'] },
      { id: 'dx_pancreatitis', name: '急性胰腺炎', expected: ['s_epigastric', 's_nausea', 's_sweat'], excluding: ['s_abd_soft', 's_ecg_stemi'] },
      { id: 'dx_cholecystitis', name: '急性胆囊炎', expected: ['s_epigastric', 's_nausea'], excluding: ['s_abd_soft', 's_ecg_stemi'] }
    ],
    consultResponses: {
      cardio: '【心内科急会诊】下壁心梗极其容易表现为上腹痛、恶心和迷走神经张力增高（心动过缓、低血压）！务必10分钟内完成ECG，确诊后立即负荷量双抗+肝素，启动急诊PCI绿色通道。切记：下壁心梗伴低血压/可疑右室受累时**慎用或禁用硝酸甘油**！',
      gi: '【消化内科会诊】查体腹部是软的、没有固定压痛，老年男性有高血压吸烟史且大汗淋漓，千万别按普通胃炎打发回家，优先排查心脏急症（心电图+心梗三项）！',
      surgery: '【普外科会诊】全腹软无腹膜刺激征，目前无外科急腹症手术指征，建议重点排查心源性疼痛。'
    },
    groundTruth: {
      diagnosisId: 'dx_stemi_inf',
      diagnosisName: '急性下壁心肌梗死 (STEMI)',
      drgGroup: 'FM19 · 急性心肌梗死急诊再灌注/内科组（北京DRG）',
      drgBenchmarkCost: 5400,
      idealDepartment: 'cardio',
      idealDisposition: 'transfer_dept',
      requiredExams: ['img_ecg', 'lab_cardiac'],
      unnecessaryExams: ['img_ctpa', 'img_egd', 'img_abd_ct', 'img_head_mri', 'lab_autoimmune'],
      requiredMeds: ['med_dapt', 'med_thrombolysis'],
      optionalGoodMeds: ['med_heparin', 'med_npo'],
      contraindicatedMeds: [
        { id: 'med_ntg', reason: '下壁心梗合并低血压(98/62)及心动过缓，警惕右室心梗，硝酸甘油可致灾难性低血压！' }
      ],
      review: {
        keyPoints: [
          '约 10%~20% 的急性下壁心梗因膈面心肌刺激迷走神经，表现为“上腹痛、恶心呕吐、心动过缓、低血压”，是急诊科头号误诊陷阱。',
          '“症状与腹部体征分离”（痛得大汗淋漓但腹部柔软无压痛）是警惕心源性/血管源性腹痛的金科玉律。',
          '胸痛/高危上腹痛患者必须在接诊 10 分钟内完成 12 导联心电图。'
        ],
        examTrap: '西综/执业医经典考点：下壁心肌梗死（II、III、aVF 抬高）常伴右室心梗及缓慢性心律失常，**禁用硝酸甘油**，低血压时首选补液扩容而非扩血管。'
      }
    }
  },

  // ==================== 病例 2：急性化脓性阑尾炎 ====================
  {
    id: 'case_appendicitis',
    title: '半夜腹痛发烧的大学生',
    department: 'surgery',
    difficulty: '入门 · 急腹症经典',
    tags: ['普外科', '急诊科', '急腹症', 'OSCE必考'],
    patient: {
      name: '林小雨',
      gender: '女',
      age: 22,
      arrival: '室友陪同来诊 · 主诉“右下腹痛 10 小时，发热”',
      persona: '大三学生，因为疼得直不起腰有点紧张，但回答条理清晰。注意：她对青霉素过敏（小时候起过全身皮疹），不会主动说，问到过敏史才会说。',
      allergy: '青霉素过敏（全身皮疹史）',
      initialVitals: { hr: 104, sbp: 112, dbp: 72, spo2: 99, rr: 20, temp: 38.4, gcs: '清醒 (15)' }
    },
    deterioration: {
      triggerTurn: 9,
      preventedByExam: 'img_abd_us',
      preventedByMed: 'med_abx_broad',
      collapseReason: '化脓性阑尾炎进展并发穿孔、弥漫性腹膜炎，出现感染性休克早期表现！',
      collapsedVitals: { hr: 132, sbp: 82, dbp: 50, spo2: 95, rr: 26, temp: 39.4, gcs: '烦躁 (14)' },
      requiredRescue: ['rescue_iv', 'rescue_o2'],
      stabilizedVitals: { hr: 108, sbp: 104, dbp: 66, spo2: 98, rr: 21, temp: 38.6, gcs: '清醒 (15)' }
    },
    symptoms: [
      { id: 's_rlq_pain', name: '右下腹持续胀痛 10 小时', category: '主诉', revealedBy: 'initial', isCritical: false },
      { id: 's_fever', name: '发热 (38.4°C)', category: '主诉', revealedBy: 'initial', isCritical: false },
      { id: 's_migrate', name: '典型转移性右下腹痛（始于脐周）', category: '现病史', revealedBy: 'interview:pain_course', isCritical: false },
      { id: 's_lmp_normal', name: '末次月经正常（14天前），无停经史', category: '月经婚育史', revealedBy: 'interview:obgyn', isCritical: false },
      { id: 's_penicillin_allergy', name: '青霉素过敏史（全身皮疹）', category: '过敏史', revealedBy: 'interview:allergy', isCritical: true },
      { id: 's_mcburney', name: '麦氏点固定压痛、反跳痛及局部肌紧张', category: '体征', revealedBy: 'exam:pe_abdomen', isCritical: true },
      { id: 's_wbc_high', name: 'WBC 16.4×10⁹/L，中性粒细胞 88%', category: '检验', revealedBy: 'exam:lab_cbc', isCritical: false },
      { id: 's_hcg_neg', name: '尿 HCG 阴性（排除宫外孕）', category: '检验', revealedBy: 'exam:lab_urine', isCritical: false },
      { id: 's_us_appendix', name: 'B超：阑尾增粗(11mm)、管壁增厚伴粪石嵌顿', category: '影像/功能', revealedBy: 'exam:img_abd_us', isCritical: true }
    ],
    interviewTopics: [
      {
        id: 'pain_course',
        label: '问腹痛演变过程（起病部位）',
        keywords: ['开始', '怎么痛', '转移', '脐周', '肚脐', '位置', '演变', '什么时候'],
        patientReply: '昨天下午一开始是肚脐周围隐隐作痛，我还以为吃坏肚子了，结果到了半夜疼痛就固定跑到右下腹去了，越疼越厉害，走路震着都疼。',
        unlocks: ['s_migrate']
      },
      {
        id: 'obgyn',
        label: '问育龄女性月经史与停经史',
        keywords: ['月经', '例假', '大姨妈', '怀孕', '停经', '末次', '妇科', '阴道'],
        patientReply: '月经一直很规律，上次是两周前来的，量也正常，没有停经也没有异常出血。',
        unlocks: ['s_lmp_normal']
      },
      {
        id: 'allergy',
        label: '问药物过敏史',
        keywords: ['过敏', '青霉素', '头孢', '药物'],
        patientReply: '哦对了医生！我小时候打青霉素起过全身红疹子，医生交代过以后不能用青霉素！头孢好像用过没事。',
        unlocks: ['s_penicillin_allergy']
      },
      {
        id: 'gi_assoc',
        label: '问恶心呕吐与大小便',
        keywords: ['恶心', '呕吐', '拉肚子', '腹泻', '大便', '小便', '尿痛', '尿频'],
        patientReply: '有点恶心、不想吃东西，吐了一次胃内容物。没有拉肚子，小便也不痛不红。',
        unlocks: []
      }
    ],
    examResults: {
      pe_abdomen: {
        summary: '腹平坦，右下腹麦氏点（McBurney点）明显固定压痛，伴反跳痛及局部腹肌紧张；结肠充气试验（Rovsing征）阳性，腰大肌试验阳性，肠鸣音减弱。',
        unlocks: ['s_mcburney']
      },
      lab_cbc: {
        table: [
          { name: '白细胞 (WBC)', val: '16.4', unit: '×10⁹/L', ref: '3.5-9.5', flag: 'H' },
          { name: '中性粒细胞百分比', val: '88.2', unit: '%', ref: '40-75', flag: 'H' },
          { name: '血红蛋白 (Hb)', val: '124', unit: 'g/L', ref: '115-150', flag: 'N' },
          { name: 'C反应蛋白 (CRP)', val: '68.5', unit: 'mg/L', ref: '< 10', flag: 'H' }
        ],
        unlocks: ['s_wbc_high']
      },
      lab_urine: {
        table: [
          { name: '尿 HCG (妊娠试验)', val: '阴性 (-)', unit: '', ref: '阴性', flag: 'N' },
          { name: '尿白细胞', val: '阴性 (-)', unit: '', ref: '阴性', flag: 'N' },
          { name: '尿潜血', val: '阴性 (-)', unit: '', ref: '阴性', flag: 'N' }
        ],
        unlocks: ['s_hcg_neg']
      },
      img_abd_us: {
        summary: '右下腹阑尾区见盲端管状低回声结构，不可压缩，直径约 11 mm，壁厚毛糙，腔内见强回声粪石伴声影，周围少量渗液。提示：急性化脓性阑尾炎伴粪石。双侧附件未见明显异常。',
        unlocks: ['s_us_appendix']
      },
      img_gyn_us: {
        summary: '子宫大小形态正常，宫腔内未见孕囊，双侧附件区未见异常包块，盆腔少量游离积液（约 12mm）。排除典型异位妊娠。',
        unlocks: []
      },
      img_abd_ct: {
        summary: '阑尾明显增粗肿胀（直径约 11.5mm），腔内见高密度粪石影，周围脂肪间隙渗出模糊，邻近腹膜轻度增厚。提示：急性化脓性阑尾炎伴粪石。',
        unlocks: ['s_us_appendix']
      },
      img_abd_xr: {
        summary: '膈下未见游离气体，未见明显气液平面。',
        unlocks: []
      }
    },
    differentialPool: [
      { id: 'dx_appendicitis', name: '急性化脓性阑尾炎', expected: ['s_rlq_pain', 's_fever', 's_migrate', 's_mcburney', 's_wbc_high', 's_us_appendix'], excluding: [] },
      { id: 'dx_ectopic', name: '异位妊娠破裂（宫外孕）', expected: ['s_rlq_pain'], excluding: ['s_lmp_normal', 's_hcg_neg'] },
      { id: 'dx_ureter_stone', name: '右侧输尿管结石', expected: ['s_rlq_pain'], excluding: ['s_mcburney', 's_us_appendix'] },
      { id: 'dx_gastroenteritis', name: '急性胃肠炎', expected: ['s_rlq_pain', 's_fever'], excluding: ['s_mcburney', 's_us_appendix'] }
    ],
    consultResponses: {
      surgery: '【普外科会诊】典型转移性右下腹痛 + 麦氏点腹膜刺激征 + 粪石嵌顿，化脓性阑尾炎明确！请予禁食水、补液、覆盖G-菌和厌氧菌抗感染（注意核查过敏史！），尽快转入普外科行腹腔镜阑尾切除术，切勿未确诊前盲目用吗啡镇痛。',
      gi: '【消化内科会诊】已出现明显局部反跳痛和肌紧张，属于外科急腹症范畴，建议首选普外科急会诊。'
    },
    groundTruth: {
      diagnosisId: 'dx_appendicitis',
      diagnosisName: '急性化脓性阑尾炎',
      drgGroup: 'GB25 · 急性阑尾炎急诊术前评估组（北京DRG）',
      drgBenchmarkCost: 560,
      idealDepartment: 'surgery',
      idealDisposition: 'transfer_dept',
      requiredExams: ['pe_abdomen', 'lab_cbc', 'lab_urine', 'img_abd_us'],
      unnecessaryExams: ['img_ctpa', 'img_egd', 'lab_cardiac', 'img_head_mri', 'img_cag'],
      requiredMeds: ['med_abx_broad', 'med_npo'],
      optionalGoodMeds: ['med_fluid_ns'],
      contraindicatedMeds: [
        { id: 'med_penicillin', reason: '患者明确有青霉素过敏史，严禁使用青霉素类药物！' },
        { id: 'med_morphine', reason: '急腹症诊治早期不宜盲目使用强效阿片类止痛药，以免掩盖腹膜炎体征延误手术时机。' }
      ],
      review: {
        keyPoints: [
          '育龄期女性右下腹痛**必须询问月经史并查尿 HCG**，排除异位妊娠破裂（OSCE 必扣分项！）。',
          '转移性右下腹痛 + 麦氏点压痛反跳痛 + WBC 升高 + B超见粪石增粗，即可确诊急性化脓性阑尾炎，首选手术切除。',
          '抗生素使用前必须核查过敏史；阑尾炎致病菌多为大肠埃希菌和脆弱拟杆菌，需用三代头孢+甲硝唑。'
        ],
        examTrap: 'OSCE 两大高发失分点：① 漏查育龄女性尿 HCG；② 漏问青霉素过敏史直接开具青霉素类药物。'
      }
    }
  },

  // ==================== 病例 3：急性肺血栓栓塞症 (PTE) ====================
  {
    id: 'case_pte',
    title: '骨科术后突发胸闷憋气的阿姨',
    department: 'resp',
    difficulty: '高级 · 高危猝死',
    tags: ['呼吸内科', '急诊科', '危重症', '丁香园经典'],
    patient: {
      name: '王秀兰',
      gender: '女',
      age: 58,
      arrival: '轮椅推入诊室 · 主诉“突发呼吸困难、胸痛 3 小时”',
      persona: '说话气短、一句得喘两口气。两周前刚做完右侧膝关节置换手术一直卧床，这两天右小腿有点肿胀发紧，自己以为是术后正常现象，不主动说。',
      allergy: '无药物过敏史',
      initialVitals: { hr: 118, sbp: 104, dbp: 68, spo2: 88, rr: 28, temp: 37.3, gcs: '清醒、焦虑 (15)' }
    },
    deterioration: {
      triggerTurn: 6,
      preventedByExam: 'img_ctpa',
      preventedByMed: 'med_heparin',
      collapseReason: '大块肺动脉血栓进一步阻塞，突发梗阻性休克与重度低氧血症（SpO₂ 跌破 75%）！',
      collapsedVitals: { hr: 142, sbp: 74, dbp: 45, spo2: 74, rr: 34, temp: 37.2, gcs: '嗜睡 (11)' },
      requiredRescue: ['rescue_o2', 'rescue_iv'],
      stabilizedVitals: { hr: 114, sbp: 96, dbp: 62, spo2: 93, rr: 24, temp: 37.3, gcs: '清醒 (14)' }
    },
    symptoms: [
      { id: 's_dyspnea', name: '突发呼吸困难、气促 (SpO₂ 88%)', category: '主诉', revealedBy: 'initial', isCritical: true },
      { id: 's_pleuritic', name: '右侧胸痛，深吸气时加重', category: '主诉', revealedBy: 'initial', isCritical: false },
      { id: 's_surgery_bed', name: '2周前行右膝关节置换术，长期卧床', category: '既往史', revealedBy: 'interview:risk_factors', isCritical: true },
      { id: 's_hemoptysis', name: '偶有痰中带少量血丝', category: '现病史', revealedBy: 'interview:cough', isCritical: false },
      { id: 's_dvt_leg', name: '右下肢肿胀（周径较对侧粗 3.5cm），Homans征(+)', category: '体征', revealedBy: 'exam:pe_limb', isCritical: true },
      { id: 's_p2_loud', name: '窦速 118 bpm，P2 亢进，双肺未闻及明显湿啰音', category: '体征', revealedBy: 'exam:pe_cardiopulm', isCritical: false },
      { id: 's_ddimer_high', name: 'D-二聚体显著升高 (4.82 mg/L)', category: '检验', revealedBy: 'exam:lab_ddimer', isCritical: true },
      { id: 's_abg_hypoxia', name: '血气：低氧血症 + 呼吸性碱中毒 (PaO2 56, PaCO2 29)', category: '检验', revealedBy: 'exam:lab_abg', isCritical: true },
      { id: 's_ecg_s1q3t3', name: 'ECG：窦性心动过速，典型 SⅠQⅢTⅢ 图形', category: '影像/功能', revealedBy: 'exam:img_ecg', isCritical: false },
      { id: 's_ctpa_pos', name: 'CTPA：右肺动脉主干及分支见大片充盈缺损', category: '影像/功能', revealedBy: 'exam:img_ctpa', isCritical: true }
    ],
    interviewTopics: [
      {
        id: 'risk_factors',
        label: '问近期手术、外伤或久坐卧床史',
        keywords: ['手术', '外伤', '卧床', '骨折', '坐车', '飞机', '腿', '肿', '既往', '病史'],
        patientReply: '呼……两周前刚在骨科做了右膝关节置换，医生让少下地，我就一直在床上躺着。这两天右小腿有点发胀发粗，我以为手术后都这样呢……',
        unlocks: ['s_surgery_bed']
      },
      {
        id: 'cough',
        label: '问咳嗽、咳痰与咯血情况',
        keywords: ['咳嗽', '咳痰', '咯血', '血丝', '发烧', '发热'],
        patientReply: '没怎么发烧，就是干咳了几声，刚才吐了口痰里面带着一点点血丝，吓死我了。',
        unlocks: ['s_hemoptysis']
      },
      {
        id: 'allergy',
        label: '问药物及造影剂过敏史',
        keywords: ['过敏', '造影剂', '碘', '肝素'],
        patientReply: '没对什么药过敏，上次术前做过增强检查也没事。',
        unlocks: []
      }
    ],
    examResults: {
      pe_cardiopulm: {
        summary: '心率 118 次/分，律齐，肺动脉瓣区第二心音（P2）亢进分裂；双肺呼吸音粗，未闻及明显干湿啰音及胸膜摩擦音。',
        unlocks: ['s_p2_loud']
      },
      pe_limb: {
        summary: '右下肢明显非凹陷性肿胀，髌骨下 10cm 处周径较左侧粗 3.5 cm，腓肠肌轻度压痛，Homans征阳性，皮温略高。',
        unlocks: ['s_dvt_leg']
      },
      lab_ddimer: {
        table: [
          { name: 'D-二聚体 (D-dimer)', val: '4.82', unit: 'mg/L FEU', ref: '< 0.50', flag: 'CRIT' },
          { name: 'PT', val: '11.8', unit: 's', ref: '10.0-14.0', flag: 'N' },
          { name: 'APTT', val: '29.5', unit: 's', ref: '25.0-36.0', flag: 'N' }
        ],
        unlocks: ['s_ddimer_high']
      },
      lab_abg: {
        table: [
          { name: 'pH', val: '7.48', unit: '', ref: '7.35-7.45', flag: 'H' },
          { name: 'PaO₂', val: '56', unit: 'mmHg', ref: '80-100', flag: 'CRIT' },
          { name: 'PaCO₂', val: '29', unit: 'mmHg', ref: '35-45', flag: 'L' },
          { name: '乳酸 (Lac)', val: '2.9', unit: 'mmol/L', ref: '0.5-1.6', flag: 'H' }
        ],
        unlocks: ['s_abg_hypoxia']
      },
      img_ecg: {
        summary: '窦性心动过速 (118 bpm)；I 导联 S 波加深，III 导联出现明显 Q 波及 T 波倒置（典型 SⅠQⅢTⅢ 征），V1-V3 导联 T 波倒置，提示急性右心室负荷增加。',
        unlocks: ['s_ecg_s1q3t3']
      },
      img_cxr: {
        summary: '右下肺纹理略稀疏，肺野未见大片实变影及气胸线。',
        unlocks: []
      },
      img_dvt_us: {
        summary: '右侧股浅静脉远段及腘静脉管腔内见低回声血栓充填，探头加压管腔不能压瘪，CDFI 未见明显血流信号。提示：右下肢深静脉血栓形成 (DVT)！',
        unlocks: ['s_dvt_leg']
      },
      img_echo: {
        summary: '床旁心脏彩超：右心室轻度扩大（RV/LV ≈ 0.95），三尖瓣轻中度反流，估测肺动脉收缩压 (PASP) 52 mmHg，提示急性肺动脉高压及右心室负荷过重。',
        unlocks: []
      },
      lab_bnp: {
        table: [
          { name: 'NT-proBNP', val: '1860', unit: 'pg/mL', ref: '< 125', flag: 'H' }
        ],
        unlocks: []
      },
      img_ctpa: {
        summary: '右肺动脉主干、右肺下叶动脉及左下叶动脉分支内见多发低密度充盈缺损，右心室轻度扩大。诊断：急性肺血栓栓塞症（PTE）。',
        unlocks: ['s_ctpa_pos']
      }
    },
    differentialPool: [
      { id: 'dx_pte', name: '急性肺血栓栓塞症 (PTE)', expected: ['s_dyspnea', 's_pleuritic', 's_surgery_bed', 's_hemoptysis', 's_dvt_leg', 's_ddimer_high', 's_abg_hypoxia', 's_ctpa_pos'], excluding: [] },
      { id: 'dx_pneumonia', name: '社区获得性肺炎', expected: ['s_dyspnea', 's_pleuritic'], excluding: ['s_ctpa_pos'] },
      { id: 'dx_pneumothorax', name: '自发性气胸', expected: ['s_dyspnea', 's_pleuritic'], excluding: ['s_ctpa_pos'] },
      { id: 'dx_acs', name: '急性冠脉综合征', expected: ['s_dyspnea', 's_pleuritic'], excluding: ['s_ctpa_pos'] }
    ],
    consultResponses: {
      resp: '【呼吸内科会诊】骨科术后卧床 + 单侧下肢肿胀 + 突发低氧胸痛，Wells 评分高危！立即吸氧、查血气与 D-二聚体，尽快完善 CTPA 确诊。若血流动力学稳定先予低分子肝素抗凝；若进展至休克需立即启动溶栓！',
      icu: '【ICU 会诊】患者 SpO₂ 仅 88% 且心率 118，属于中高危肺栓塞，建议密切监测血压和血氧，随时准备转入 ICU 监护或溶栓。'
    },
    groundTruth: {
      diagnosisId: 'dx_pte',
      diagnosisName: '急性肺血栓栓塞症 (PTE)',
      drgGroup: 'EC29 · 肺栓塞急诊确诊与抗凝启动组（北京DRG）',
      drgBenchmarkCost: 1450,
      idealDepartment: 'resp',
      idealDisposition: 'admit_current',
      requiredExams: ['pe_limb', 'lab_ddimer', 'lab_abg', 'img_ctpa'],
      unnecessaryExams: ['img_egd', 'img_abd_us', 'lab_amylase', 'img_cag', 'img_head_mri'],
      requiredMeds: ['med_heparin'],
      optionalGoodMeds: ['med_thrombolysis', 'med_npo'],
      contraindicatedMeds: [],
      review: {
        keyPoints: [
          'PTE 经典三联征（呼吸困难、胸痛、咯血）虽不总同时出现，但**骨科/盆腔术后卧床 + 单侧下肢肿胀（DVT）**是最关键的高危线索。',
          '血气分析典型表现为**低氧血症 + 低碳酸血症 + 呼吸性碱中毒**；ECG 可见 SⅠQⅢTⅢ。',
          'CTPA 是确诊 PTE 的一线金标准；高度怀疑且无出血禁忌时，甚至可在等待 CTPA 前即启动抗凝治疗。'
        ],
        examTrap: '西综经典考点：D-二聚体阴性可**排除**低中危 PTE，但阳性特异性不高（术后也会高），必须靠 **CTPA** 确诊。'
      }
    }
  },

  // ==================== 病例 4：消化性溃疡并发上消化道出血 ====================
  {
    id: 'case_ugib',
    title: '解柏油样黑便、头晕乏力的老先生',
    department: 'gi',
    difficulty: '中级 · 用药禁忌坑',
    tags: ['消化内科', '急诊科', '失血休克', '用药安全'],
    patient: {
      name: '陈德华',
      gender: '男',
      age: 67,
      arrival: '家属扶入 · 主诉“解黑便 2 天，站起时头晕眼前发黑”',
      persona: '性格温和的退休教师。因为膝盖骨关节炎，近两个月每天自己买“布洛芬”和“阿司匹林”吃，觉得是非处方药不算啥病，只有医生追问用药史才说。',
      allergy: '无明确过敏史',
      initialVitals: { hr: 112, sbp: 92, dbp: 58, spo2: 98, rr: 22, temp: 36.7, gcs: '清醒、乏力 (15)' }
    },
    deterioration: {
      triggerTurn: 7,
      preventedByExam: 'lab_cbc',
      preventedByMed: 'med_ppi',
      collapseReason: '活动性消化道再出血，患者突发呕暗红色血块约 400 mL，进入失血性休克！',
      collapsedVitals: { hr: 136, sbp: 72, dbp: 42, spo2: 94, rr: 28, temp: 36.4, gcs: '意识淡漠 (12)' },
      requiredRescue: ['rescue_iv', 'rescue_blood'],
      stabilizedVitals: { hr: 102, sbp: 100, dbp: 62, spo2: 98, rr: 20, temp: 36.6, gcs: '清醒 (15)' }
    },
    symptoms: [
      { id: 's_melena', name: '解柏油样黏稠黑便 2 天', category: '主诉', revealedBy: 'initial', isCritical: true },
      { id: 's_syncope', name: '体位性头晕、眼前发黑、乏力', category: '主诉', revealedBy: 'initial', isCritical: true },
      { id: 's_nsaid_use', name: '近2月长期自行口服布洛芬+阿司匹林', category: '用药史', revealedBy: 'interview:meds', isCritical: true },
      { id: 's_ulcer_hx', name: '既往有十二指肠球部溃疡病史', category: '既往史', revealedBy: 'interview:history', isCritical: false },
      { id: 's_anemia_sign', name: '睑结膜及甲床明显苍白（贫血貌）', category: '体征', revealedBy: 'exam:pe_general', isCritical: false },
      { id: 's_hb_low', name: '血红蛋白急剧下降 (Hb 68 g/L)', category: '检验', revealedBy: 'exam:lab_cbc', isCritical: true },
      { id: 's_bun_high', name: '尿素氮升高 (BUN 13.8 mmol/L) 而肌酐正常', category: '检验', revealedBy: 'exam:lab_bmp', isCritical: false },
      { id: 's_ob_pos', name: '大便潜血试验强阳性 (++++)', category: '检验', revealedBy: 'exam:lab_stool', isCritical: false },
      { id: 's_egd_ulcer', name: '急诊胃镜：十二指肠球部前壁溃疡伴活动性渗血 (Forrest Ib)', category: '影像/功能', revealedBy: 'exam:img_egd', isCritical: true }
    ],
    interviewTopics: [
      {
        id: 'meds',
        label: '追问近期止痛药/抗凝药用药史',
        keywords: ['吃什么药', '止痛药', '布洛芬', '阿司匹林', '抗凝', '用药', '保健品', '关节'],
        patientReply: '哦！我这两个月膝盖关节炎犯了，药店买了布洛芬每天吃两片，再加上听朋友说吃阿司匹林通血管，就顺便一起吃了……医生，这俩药不能一起吃吗？',
        unlocks: ['s_nsaid_use']
      },
      {
        id: 'history',
        label: '问既往胃病/肝病病史',
        keywords: ['胃病', '溃疡', '肝硬化', '乙肝', '喝酒', '饮酒', '既往', '病史'],
        patientReply: '十年前胃镜查过一次十二指肠溃疡，后来不痛就没复查。平时滴酒不沾，也没有乙肝和肝硬化。',
        unlocks: ['s_ulcer_hx']
      },
      {
        id: 'bleed_detail',
        label: '问黑便次数及有无呕血',
        keywords: ['呕血', '吐血', '几次', '黑便', '血', '量', '颜色'],
        patientReply: '这两天拉了五六次，黑得发亮像柏油一样，特别黏。刚才来医院前有点反胃，还没吐出血来。',
        unlocks: []
      }
    ],
    examResults: {
      pe_general: {
        summary: '贫血貌，双侧睑结膜、口唇及甲床明显苍白，皮肤湿凉，无肝掌、蜘蛛痣及巩膜黄染。',
        unlocks: ['s_anemia_sign']
      },
      pe_abdomen: {
        summary: '腹平软，剑突下轻度压痛，无反跳痛及肌紧张，肝脾肋下未触及，移动性浊音阴性，肠鸣音活跃（约 9 次/分）。',
        unlocks: []
      },
      lab_cbc: {
        table: [
          { name: '血红蛋白 (Hb)', val: '68', unit: 'g/L', ref: '130-175', flag: 'CRIT' },
          { name: '红细胞压积 (Hct)', val: '21.5', unit: '%', ref: '40-50', flag: 'L' },
          { name: '血小板 (PLT)', val: '188', unit: '×10⁹/L', ref: '125-350', flag: 'N' },
          { name: '白细胞 (WBC)', val: '8.9', unit: '×10⁹/L', ref: '3.5-9.5', flag: 'N' }
        ],
        unlocks: ['s_hb_low']
      },
      lab_bmp: {
        table: [
          { name: '尿素氮 (BUN)', val: '13.8', unit: 'mmol/L', ref: '3.1-8.0', flag: 'H' },
          { name: '肌酐 (Cr)', val: '78', unit: 'μmol/L', ref: '57-97', flag: 'N' },
          { name: '白蛋白 (Alb)', val: '38', unit: 'g/L', ref: '40-55', flag: 'L' }
        ],
        unlocks: ['s_bun_high']
      },
      lab_stool: {
        table: [
          { name: '大便性状', val: '柏油样黑便', unit: '', ref: '黄色软便', flag: 'H' },
          { name: '大便潜血 (OB)', val: '强阳性 (++++)', unit: '', ref: '阴性', flag: 'CRIT' }
        ],
        unlocks: ['s_ob_pos']
      },
      lab_bloodtype: {
        table: [
          { name: 'ABO 血型', val: 'A 型', unit: '', ref: '-', flag: 'N' },
          { name: 'Rh(D) 血型', val: '阳性 (+)', unit: '', ref: '-', flag: 'N' },
          { name: '不规则抗体筛查', val: '阴性 (-)', unit: '', ref: '阴性', flag: 'N' }
        ],
        unlocks: []
      },
      pe_dre: {
        summary: '直肠指诊未触及明显肿物及压痛，退指见指套染有典型柏油样黏稠黑便。',
        unlocks: []
      },
      img_egd: {
        summary: '食管静脉无曲张；胃底体黏膜散在充血；十二指肠球部前壁见约 1.2×1.0 cm 深大溃疡，基底见活动性渗血（Forrest Ib级），内镜下予钛夹止血。',
        unlocks: ['s_egd_ulcer']
      }
    },
    differentialPool: [
      { id: 'dx_ugib_ulcer', name: '消化性溃疡并发上消化道出血', expected: ['s_melena', 's_syncope', 's_nsaid_use', 's_ulcer_hx', 's_hb_low', 's_bun_high', 's_egd_ulcer'], excluding: [] },
      { id: 'dx_varices', name: '肝硬化食管胃底静脉曲张破裂', expected: ['s_melena', 's_syncope', 's_hb_low'], excluding: ['s_egd_ulcer'] },
      { id: 'dx_gastric_ca', name: '胃癌并出血', expected: ['s_melena', 's_hb_low'], excluding: ['s_egd_ulcer'] },
      { id: 'dx_lower_gi', name: '下消化道出血', expected: ['s_hb_low'], excluding: ['s_egd_ulcer'] }
    ],
    consultResponses: {
      gi: '【消化内科会诊】NSAIDs + 阿司匹林叠加使用是消化性溃疡出血的经典诱因！当前 Hb 68 g/L、休克指数 >1，立即禁食水、快速补液、大剂量静推 PPI 抑酸，准备输血，生命体征稳定后 24 小时内行急诊胃镜止血！严禁再给任何抗血小板/抗凝药！',
      icu: '【ICU 会诊】患者处于失血性休克代偿期，务必先建双静脉通路补液和配血，若出现再呕血或血压继续下滑请直接转 ICU。'
    },
    groundTruth: {
      diagnosisId: 'dx_ugib_ulcer',
      diagnosisName: '消化性溃疡并发上消化道出血',
      drgGroup: 'GK23 · 上消化道出血急诊内镜止血组（北京DRG）',
      drgBenchmarkCost: 1650,
      idealDepartment: 'gi',
      idealDisposition: 'admit_current',
      requiredExams: ['lab_cbc', 'lab_stool', 'img_egd'],
      unnecessaryExams: ['img_ctpa', 'img_abd_ct', 'lab_cardiac', 'img_head_mri', 'img_cag'],
      requiredMeds: ['med_ppi', 'med_fluid_ns', 'med_npo'],
      optionalGoodMeds: ['med_octreotide'],
      contraindicatedMeds: [
        { id: 'med_dapt', reason: '活动性上消化道大出血严禁使用阿司匹林等抗血小板药物，会加重致命性出血！' },
        { id: 'med_heparin', reason: '活动性消化道出血属于抗凝绝对禁忌症！' },
        { id: 'med_thrombolysis', reason: '活动性内脏出血严禁溶栓！' }
      ],
      review: {
        keyPoints: [
          '休克指数（HR/SBP = 112/92 ≈ 1.22）> 1.0 且出现体位性黑矇，提示失血量已超过 1000 mL（占循环血量 20%~30%）。',
          '“肠源性氮质血症”：上消化道出血后血液蛋白在肠道分解吸收，表现为 **BUN 升高而 Cr 正常**，是西综高频特征。',
          '治疗铁三角：**禁食水 + 液体复苏/输血（Hb < 70 g/L 启动限制性输血）+ 大剂量 PPI 静推 + 急诊胃镜止血**。'
        ],
        examTrap: '布洛芬 + 阿司匹林双重 NSAIDs 叠加损伤胃黏膜是临床极常见诱因；活动性出血时绝对禁用抗板/抗凝药。'
      }
    }
  },

  // ==================== 病例 5：糖尿病酮症酸中毒 (DKA) 伴感染 ====================
  {
    id: 'case_dka',
    title: '腹痛呕吐、呼吸深快的年轻小伙',
    department: 'icu',
    difficulty: '高级 · 跨科伪装',
    tags: ['ICU', '内分泌科', '急诊科', '西综压轴'],
    patient: {
      name: '周明宇',
      gender: '男',
      age: 26,
      arrival: '120 送入急诊 · 主诉“恶心呕吐、全腹隐痛 1 天，精神萎靡”',
      persona: '程序员，精神很差、说话有气无力。2年前体检查出1型糖尿病，最近一周重感冒发烧，因为吃不下饭就自己把胰岛素全停了。',
      allergy: '无药物过敏史',
      initialVitals: { hr: 124, sbp: 94, dbp: 58, spo2: 99, rr: 30, temp: 38.1, gcs: '嗜睡 (13)' }
    },
    deterioration: {
      triggerTurn: 6,
      preventedByExam: 'lab_abg',
      preventedByMed: 'med_fluid_ns',
      collapseReason: '重度代谢性酸中毒与严重脱水未纠正，患者进入酮症酸中毒昏迷与休克！',
      collapsedVitals: { hr: 144, sbp: 76, dbp: 44, spo2: 95, rr: 34, temp: 38.3, gcs: '昏迷 (6)' },
      requiredRescue: ['rescue_iv', 'rescue_o2'],
      stabilizedVitals: { hr: 116, sbp: 98, dbp: 60, spo2: 99, rr: 26, temp: 38.0, gcs: '嗜睡转清 (12)' }
    },
    symptoms: [
      { id: 's_dka_abd', name: '全腹隐痛、频繁恶心呕吐 1 天', category: '主诉', revealedBy: 'initial', isCritical: false },
      { id: 's_drowsy', name: '精神萎靡、嗜睡 (GCS 13)', category: '主诉', revealedBy: 'initial', isCritical: true },
      { id: 's_stop_insulin', name: '1型糖尿病史，近3天因感冒擅自停用胰岛素', category: '既往史', revealedBy: 'interview:history', isCritical: true },
      { id: 's_polyuria', name: '近3天明显口渴、多饮、多尿', category: '现病史', revealedBy: 'interview:thirst', isCritical: false },
      { id: 's_kussmaul', name: '深大呼吸 (Kussmaul呼吸) + 呼气烂苹果味 + 明显脱水征', category: '体征', revealedBy: 'exam:pe_general', isCritical: true },
      { id: 's_glu_high', name: '急诊血糖 28.6 mmol/L，血酮 5.4 mmol/L', category: '检验', revealedBy: 'exam:lab_bmp', isCritical: true },
      { id: 's_abg_acidosis', name: '血气：高阴离子间隙代酸 (pH 7.12, HCO3- 9.2, AG 26)', category: '检验', revealedBy: 'exam:lab_abg', isCritical: true },
      { id: 's_urine_ketone', name: '尿糖 (++++)，尿酮体 (+++)', category: '检验', revealedBy: 'exam:lab_urine', isCritical: false }
    ],
    interviewTopics: [
      {
        id: 'history',
        label: '问既往基础病与停药史',
        keywords: ['糖尿病', '血糖', '胰岛素', '基础病', '停药', '感冒', '发烧', '既往', '病史'],
        patientReply: '我……有1型糖尿病两年了。前几天重感冒发烧、吃不下东西，我就怕低血糖，把胰岛素给停了三天……',
        unlocks: ['s_stop_insulin']
      },
      {
        id: 'thirst',
        label: '问口渴、喝水与排尿情况',
        keywords: ['口渴', '喝水', '多饮', '多尿', '小便', '尿', '体重'],
        patientReply: '嘴干得要命，喝多少水都不解渴，而且老跑厕所，今天早上开始尿反而少了，整个人发飘。',
        unlocks: ['s_polyuria']
      },
      {
        id: 'allergy',
        label: '问过敏史',
        keywords: ['过敏'],
        patientReply: '没有药物过敏……',
        unlocks: []
      }
    ],
    examResults: {
      pe_general: {
        summary: '明显脱水貌（眼窝凹陷、皮肤弹性差、舌干），呈深大呼吸（Kussmaul 呼吸，30次/分），呼气中可闻及明显烂苹果味（丙酮味）。',
        unlocks: ['s_kussmaul']
      },
      pe_abdomen: {
        summary: '全腹轻度弥漫压痛，无固定压痛点，无反跳痛及板状腹，肠鸣音减弱。',
        unlocks: []
      },
      lab_bmp: {
        table: [
          { name: '随机静脉血糖', val: '28.6', unit: 'mmol/L', ref: '3.9-7.8', flag: 'CRIT' },
          { name: '血 β-羟丁酸 (血酮)', val: '5.4', unit: 'mmol/L', ref: '< 0.6', flag: 'CRIT' },
          { name: '血钾 (K⁺)', val: '4.1', unit: 'mmol/L', ref: '3.5-5.5', flag: 'N' },
          { name: '血钠 (Na⁺)', val: '132', unit: 'mmol/L', ref: '137-147', flag: 'L' },
          { name: '肌酐 (Cr)', val: '118', unit: 'μmol/L', ref: '57-97', flag: 'H' }
        ],
        unlocks: ['s_glu_high']
      },
      lab_abg: {
        table: [
          { name: 'pH', val: '7.12', unit: '', ref: '7.35-7.45', flag: 'CRIT' },
          { name: 'HCO₃⁻', val: '9.2', unit: 'mmol/L', ref: '22-27', flag: 'CRIT' },
          { name: 'PaCO₂', val: '22', unit: 'mmHg', ref: '35-45', flag: 'L' },
          { name: '阴离子间隙 (AG)', val: '26', unit: 'mmol/L', ref: '8-16', flag: 'CRIT' }
        ],
        unlocks: ['s_abg_acidosis']
      },
      lab_urine: {
        table: [
          { name: '尿葡萄糖', val: '++++', unit: '', ref: '阴性', flag: 'CRIT' },
          { name: '尿酮体', val: '+++', unit: '', ref: '阴性', flag: 'CRIT' }
        ],
        unlocks: ['s_urine_ketone']
      },
      img_head_ct: {
        summary: '脑实质未见明确出血或大面积梗死灶，中线结构居中。排除急性脑出血。',
        unlocks: []
      },
      lab_cbc: {
        table: [
          { name: '白细胞 (WBC)', val: '15.2', unit: '×10⁹/L', ref: '3.5-9.5', flag: 'H' },
          { name: '中性粒细胞百分比', val: '84.0', unit: '%', ref: '40-75', flag: 'H' }
        ],
        unlocks: []
      }
    },
    differentialPool: [
      { id: 'dx_dka', name: '糖尿病酮症酸中毒 (DKA)', expected: ['s_dka_abd', 's_drowsy', 's_stop_insulin', 's_polyuria', 's_kussmaul', 's_glu_high', 's_abg_acidosis', 's_urine_ketone'], excluding: [] },
      { id: 'dx_pancreatitis', name: '急性胰腺炎', expected: ['s_dka_abd'], excluding: ['s_kussmaul', 's_abg_acidosis'] },
      { id: 'dx_gastroenteritis', name: '急性胃肠炎', expected: ['s_dka_abd'], excluding: ['s_kussmaul', 's_glu_high', 's_abg_acidosis'] },
      { id: 'dx_hhs', name: '高渗性高血糖状态 (HHS)', expected: ['s_drowsy', 's_glu_high'], excluding: ['s_abg_acidosis'] }
    ],
    consultResponses: {
      endo: '【内分泌科会诊】典型 1 型糖尿病停用胰岛素 + 感染诱发的重度 DKA！治疗首要关键是**立即生理盐水积极补液**，同步**小剂量胰岛素持续静滴 (0.1 U/kg·h)**，并且**见尿补钾**（虽然当前血钾 4.1 看似正常，但体内总钾严重缺乏，用胰岛素后会迅速低钾！）。pH 7.12 且意识嗜睡，建议收 ICU 监护！',
      surgery: '【普外科会诊】DKA 本身极易引起“假性急腹症”（腹痛呕吐、白细胞升高），切忌误当外科急腹症拉去开刀！先纠酸补液，腹痛多可自行缓解。',
      icu: '【ICU 会诊】pH 7.12、意识嗜睡、心率 124，符合重度 DKA 收治指征，请立即扩容+小剂量胰岛素+补钾并转入 ICU 严密监测血糖血气和血钾。'
    },
    groundTruth: {
      diagnosisId: 'dx_dka',
      diagnosisName: '糖尿病酮症酸中毒 (DKA)',
      drgGroup: 'KB11 · 糖尿病酮症酸中毒急诊ICU收治组（北京DRG）',
      drgBenchmarkCost: 680,
      idealDepartment: 'icu',
      idealDisposition: 'admit_icu',
      requiredExams: ['pe_general', 'lab_bmp', 'lab_abg', 'lab_urine'],
      unnecessaryExams: ['img_ctpa', 'img_egd', 'img_abd_ct', 'img_cag', 'img_head_mri'],
      requiredMeds: ['med_fluid_ns', 'med_insulin', 'med_kcl'],
      optionalGoodMeds: ['med_abx_broad', 'med_npo'],
      contraindicatedMeds: [
        { id: 'med_morphine', reason: '患者已意识嗜睡，使用吗啡会抑制呼吸中枢、加重酸中毒和昏迷！' }
      ],
      review: {
        keyPoints: [
          'DKA 常以**腹痛、呕吐、白细胞升高**伪装成外科急腹症，切记闻呼吸气味（烂苹果味）、观察 Kussmaul 深大呼吸并测指尖血糖与血气！',
          'DKA 救治核心三步：**① 补液是首要关键**（先盐后糖）；**② 小剂量胰岛素持续静滴**（0.1 U/kg·h）；**③ 见尿补钾**（即使初测血钾正常，纠酸+胰岛素后极易突发致命性低钾）。',
          '重度 DKA（pH < 7.15 或意识障碍）应收入 ICU 监测。'
        ],
        examTrap: '西综最爱考：① DKA 治疗的**首要措施**是补液而非立刻大剂量推胰岛素；② pH ≥ 7.0 时原则上**不常规补碱**（碳酸氢钠）；③ 血钾正常仍需见尿补钾。'
      }
    }
  }
];
