window.ClinSim = window.ClinSim || {};

window.ClinSim.PRICING_POLICY = {
  hospitalName: '北京协和医院（北京市公立三甲普通部参考口径）',
  triageFeeER: 70,
  triageFeeOutpatient: 50,
  inpatientDailyBedAndCare: 120, // 北京市三级医院普通病房床位费+一级护理费日参考 ¥120/天
  consultFee: 50,
  note: '执行北京市医保局统一医疗服务价格、药品零加成（国家集采中选价参考）及医用耗材分项零差率计费。'
};

window.ClinSim.CLINICAL_MODES = [
  {
    id: 'outpatient',
    name: '门诊模式',
    icon: '🏥',
    triageFee: 50,
    turnOffset: 3,
    desc: '日间普通/发热门诊接诊：医事费¥50，节奏平稳，重在精准分流、阶梯检查与传染病首诊拦截。'
  },
  {
    id: 'emergency',
    name: '急诊模式',
    icon: '🚑',
    triageFee: 70,
    turnOffset: 0,
    desc: '急诊抢救室实战：医事费¥70，病情恶化更快，随时触发 CODE BLUE 抢救与绿色通道考核。'
  },
  {
    id: 'inpatient',
    name: '住院医模式',
    icon: '🛏️',
    triageFee: 120,
    turnOffset: 2,
    desc: '病房管床住院医：按日计收床位护理费(¥120/天)，支持「推进次日查房」观察医嘱真实疗效与住院日DRG控费。'
  }
];

window.ClinSim.DEPARTMENTS = [
  { id: 'all', name: '全部科室（医院总览）' },
  { id: 'special', name: '🦠 特殊/传染病专场' },
  { id: 'er', name: '急诊科' },
  { id: 'infect', name: '感染内科 / 发热门诊' },
  { id: 'cardio', name: '心内科' },
  { id: 'resp', name: '呼吸内科' },
  { id: 'gi', name: '消化内科' },
  { id: 'surgery', name: '普外科' },
  { id: 'endo', name: '内分泌科' },
  { id: 'icu', name: '重症医学科 (ICU)' }
];

window.ClinSim.DISPOSITIONS = [
  { id: 'outpatient', name: '门诊带药离院（常规随诊）', needsDept: false },
  { id: 'isolate_home', name: '门诊对症带药 + 居家防蚊/隔离宣教 + 传染病直报', needsDept: false },
  { id: 'admit_current', name: '收入当前科室普通病房住院', needsDept: false },
  { id: 'transfer_dept', name: '转入专科住院 / 急诊手术', needsDept: true },
  { id: 'isolate_ward', name: '收入感染科负压/单间隔离病房 + 传染病网络直报', needsDept: false },
  { id: 'isolate_bsl4', name: '🚨 最高级生物安全负压隔离 + 2小时内紧急上报疾控中心 (CDC)', needsDept: false },
  { id: 'admit_icu', name: '紧急收入重症医学科 (ICU)', needsDept: false }
];

// 检查检验目录已独立拆分至 js/exams_catalog.js（12大类 260+项全量化检查）

// ==================== 2. 完整临床药房与治疗医嘱字典（6大类，48项） ====================
window.ClinSim.MED_CATEGORIES = [
  { id: 'cardio', name: '心血管与抗栓' },
  { id: 'resp', name: '呼吸与抗过敏' },
  { id: 'gi', name: '消化与肝胆' },
  { id: 'abx', name: '抗感染药物' },
  { id: 'endo_fluid', name: '内分泌与补液电解质' },
  { id: 'support_pain', name: '镇痛镇静与基础医嘱' }
];

function mkMed(id, cat, name, drugCost, consumableCost, tags, desc) {
  return { id, cat, name, drugCost, consumableCost, cost: drugCost + consumableCost, tags, desc };
}

window.ClinSim.MEDICATIONS = [
  // 心血管与抗栓 (11项)
  mkMed('med_dapt', 'cardio', '阿司匹林(300mg) + 替格瑞洛(180mg) 负荷双抗', 18, 0, ['antiplatelet', 'nsaid'], '第三批国采替格瑞洛+阿司匹林零加成价，ACS核心负荷抗板'),
  mkMed('med_clopidogrel', 'cardio', '硫酸氢氯吡格雷 (300mg 负荷)', 12, 0, ['antiplatelet'], '国采氯吡格雷，用于溶栓联合或替格瑞洛不耐受患者'),
  mkMed('med_ntg', 'cardio', '硝酸甘油（舌下/避光微泵静滴）', 12, 18, ['vasodilator'], '扩冠降前负荷（低血压及下壁右室心梗绝对禁忌！）'),
  mkMed('med_heparin', 'cardio', '依诺肝素（低分子肝素）皮下抗凝', 26, 4, ['anticoagulant'], '第八批国采参考价（0.4ml×2支约¥26 + 注射耗材¥4）'),
  mkMed('med_ufh', 'cardio', '普通肝素钠持续微泵抗凝（监测APTT）', 14, 22, ['anticoagulant'], '高危PTE/重度肾衰抗凝及急诊PCI术前抗凝'),
  mkMed('med_thrombolysis', 'cardio', '阿替普酶 (rt-PA) 溶栓 / 启动急诊 PCI 通道', 4800, 35, ['reperfusion'], '爱通立 50mg 医保谈判挂网参考价（含微泵管路耗材¥35）'),
  mkMed('med_metoprolol', 'cardio', '酒石酸美托洛尔（β受体阻滞剂）', 15, 0, ['beta_blocker'], '减慢心率降心肌耗氧（心动过缓、急性心衰/休克、哮喘禁用）'),
  mkMed('med_amiodarone', 'cardio', '盐酸胺碘酮注射液（抗心律失常）', 28, 22, ['antiarrhythmic'], '室速/室颤复律后维持及伴心衰的快速房颤转复'),
  mkMed('med_urapidil', 'cardio', '盐酸乌拉地尔 / 硝普钠（急诊降压微泵）', 36, 24, ['antihypertensive'], '高血压急症、主动脉夹层快速平稳控制血压'),
  mkMed('med_statin', 'cardio', '阿托伐他汀钙 (40mg 强化调脂稳斑)', 8, 0, ['statin'], '国采他汀零加成价，ACS 早期强化稳定斑块'),
  mkMed('med_rivaroxaban', 'cardio', '利伐沙班片（新型口服抗凝药 NOAC）', 16, 0, ['anticoagulant'], '国采 NOAC，用于中低危肺栓塞/DVT/非瓣膜房颤长期抗凝'),

  // 呼吸与抗过敏 (6项)
  mkMed('med_nebulizer', 'resp', '沙丁胺醇 + 异丙托溴铵 + 布地奈德雾化', 24, 16, ['bronchodilator'], '支气管哮喘急性发作/AECOPD 解痉平喘（含一次性雾化面罩¥16）'),
  mkMed('med_methylpred', 'resp', '注射用甲泼尼龙 / 地塞米松（重症抗炎激素）', 24, 18, ['steroid'], '重型/低氧型新冠(地塞米松6mg/d降死亡率)、重症哮喘抗炎（水痘活动期慎用加量！）'),
  mkMed('med_aminophylline', 'resp', '多索茶碱 / 氨茶碱注射液（静滴）', 22, 18, ['bronchodilator'], '舒张支气管平滑肌（注意心律失常与中毒窗口）'),
  mkMed('med_mucolytic', 'resp', '盐酸氨溴索 / 乙酰半胱氨酸祛痰', 18, 16, ['mucolytic'], '稀释痰液促进气道引流'),
  mkMed('med_epinephrine_im', 'resp', '肾上腺素 (0.3~0.5mg 肌注 · 过敏性休克首药)', 8, 4, ['anaphylaxis'], '严重过敏反应/过敏性休克第一时间大腿外侧肌注'),
  mkMed('med_antihistamine', 'resp', '异丙嗪 / 氯雷他定（抗组胺）', 10, 4, ['antihistamine'], '辅助缓解过敏性皮疹、荨麻疹及喉头水肿'),

  // 消化与肝胆 (7项)
  mkMed('med_ppi', 'gi', '艾司奥美拉唑钠 (80mg 静推+8mg/h 泵入)', 18, 22, ['ppi'], '第五批国采注射剂（2支¥18 + 精密输液/微泵耗材¥22）'),
  mkMed('med_octreotide', 'gi', '注射用生长抑素 / 奥曲肽（持续微泵）', 78, 22, ['hemostasis'], '第八批国采参考价，降低门脉与内脏血流控制上消化道出血/胰腺炎'),
  mkMed('med_terlipressin', 'gi', '特利加压素（食管胃底静脉曲张出血）', 185, 12, ['hemostasis'], '肝硬化门脉高压食管静脉曲张破裂大出血一线缩血管药'),
  mkMed('med_txa', 'gi', '氨甲环酸 / 血凝酶（辅助止血）', 24, 16, ['hemostasis'], '抗纤溶止血（高血栓风险及PTE患者禁忌！）'),
  mkMed('med_spasmolytic', 'gi', '消旋山莨菪碱 (654-2 · 解痉止痛)', 8, 6, ['antispasmodic'], '胆绞痛、肾绞痛及胃肠痉挛（青光眼、肠梗阻、前列腺增生慎用）'),
  mkMed('med_lactulose', 'gi', '乳果糖 + 门冬氨酸鸟氨酸（降血氨）', 62, 18, ['hepatic'], '肝性脑病清除肠道产氨并促进尿素循环'),
  mkMed('med_antiemetic', 'gi', '昂丹司琼 / 甲氧氯普胺（止吐）', 14, 12, ['antiemetic'], '控制剧烈恶心呕吐（机械性肠梗阻禁用胃动力药）'),

  // 抗感染药物 (8项)
  mkMed('med_abx_broad', 'abx', '头孢曲松 + 甲硝唑（广谱覆盖 G-/厌氧菌）', 32, 24, ['antibiotic'], '急腹症、阑尾炎、胆道及腹腔感染经典联合（集采药¥32+输液耗材¥24）'),
  mkMed('med_penicillin', 'abx', '哌拉西林钠他唑巴坦（青霉素类广谱）', 48, 18, ['penicillin', 'antibiotic'], '覆盖铜绿假单胞菌的强效青霉素复方（务必核查青霉素过敏史！）'),
  mkMed('med_meropenem', 'abx', '美罗培南（碳青霉烯类 · 特殊使用级）', 168, 22, ['antibiotic', 'carbapenem'], '脓毒性休克/多重耐药重症感染经验覆盖（轻症滥用影响DRG与抗菌管控）'),
  mkMed('med_vancomycin', 'abx', '盐酸万古霉素（覆盖 MRSA）', 135, 22, ['antibiotic'], '耐甲氧西林金葡菌感染及重症脑膜炎覆盖（需监测肾功与谷浓度）'),
  mkMed('med_moxifloxacin', 'abx', '莫西沙星 / 左氧氟沙星（呼吸喹诺酮）', 36, 18, ['antibiotic'], '社区获得性肺炎（覆盖非典型病原体）及复杂尿路感染'),
  mkMed('med_azithromycin', 'abx', '阿奇霉素注射液（大环内酯类）', 28, 18, ['antibiotic'], '支原体、衣原体、军团菌肺炎一线联合用药'),
  mkMed('med_oseltamivir', 'abx', '磷酸奥司他韦胶囊（抗流感病毒）', 22, 0, ['antiviral'], '甲/乙型流感发病 48 小时内黄金抗病毒治疗'),
  mkMed('med_paxlovid', 'abx', '奈玛特韦/利托那韦 (Paxlovid · 抗新冠病毒)', 1730, 0, ['antiviral'], '高危重型新冠早期特效抗病毒药（医保挂网价参考，注意CYP3A4药物相互作用！）'),
  mkMed('med_acyclovir', 'abx', '注射用阿昔洛韦（抗水痘/疱疹病毒）', 46, 22, ['antiviral'], '成人重症水痘、水痘肺炎及免疫低下 VZV 感染一线静脉抗病毒'),
  mkMed('med_streptomycin', 'abx', '链霉素 / 庆大霉素 + 多西环素（鼠疫特效抗菌）', 38, 20, ['antibiotic'], '甲类传染病肺鼠疫/腺鼠疫指南首选一线联合抗菌方案（早期足量！）'),
  mkMed('med_fluconazole', 'abx', '氟康唑 / 卡泊芬净（抗真菌）', 88, 18, ['antifungal'], '免疫抑制或ICU重症侵袭性真菌感染治疗'),

  // 内分泌与补液电解质 (8项)
  mkMed('med_fluid_ns', 'endo_fluid', '0.9% 氯化钠注射液 (1500mL 积极补液)', 15, 22, ['fluid'], '生理盐水3袋¥15 + 留置针及一次性输液器耗材¥22，DKA/休克首步复苏'),
  mkMed('med_fluid_rl', 'endo_fluid', '乳酸钠林格液 (1000mL 平衡晶体液)', 16, 20, ['fluid'], '失血/创伤/脓毒症休克平衡晶体扩容，减少高氯性酸中毒'),
  mkMed('med_fluid_gs', 'endo_fluid', '5% / 50% 葡萄糖注射液（低血糖/DKA血糖<13.9换液）', 12, 16, ['fluid'], '低血糖昏迷立即静推50%GS，或DKA血糖降至13.9后改含糖液'),
  mkMed('med_insulin', 'endo_fluid', '生物合成人胰岛素（小剂量 0.1 U/kg·h 静滴）', 24, 22, ['insulin'], '胰岛素专项国采价¥24 + 微量泵延长管耗材¥22，DKA核心消酮降糖'),
  mkMed('med_kcl', 'endo_fluid', '10% 氯化钾注射液（见尿补钾）', 6, 8, ['potassium'], 'DKA及重度低钾血症补钾（严禁静脉直接推注！）'),
  mkMed('med_nahco3', 'endo_fluid', '5% 碳酸氢钠注射液（纠酸碱化）', 14, 16, ['alkali'], '仅用于极重度酸中毒 (pH < 7.0) 或高钾血症抢救，DKA常规禁用'),
  mkMed('med_ca_gluconate', 'endo_fluid', '10% 葡萄糖酸钙（稳膜抗高钾/低钙抽搐）', 10, 8, ['electrolyte'], '高钾血症伴心电图改变时第一时间静推拮抗心肌毒性'),
  mkMed('med_furosemide', 'endo_fluid', '呋塞米注射液（袢利尿剂）', 8, 8, ['diuretic'], '急性左心衰肺水肿快速利尿降前负荷（低血容量休克禁用）'),
  mkMed('med_mannitol', 'endo_fluid', '20% 甘露醇注射液 (125~250mL 快速静滴)', 18, 18, ['osmotic'], '脑出血/脑水肿/脑疝紧急脱水降颅压'),
  mkMed('med_albumin', 'endo_fluid', '人血白蛋白 (10g 静滴 · 胶体扩容)', 395, 20, ['colloid'], '肝硬化大量放腹水、低蛋白水肿或难治性休克扩容（高值注意DRG）'),

  // 镇痛镇静与基础医嘱 (6项)
  mkMed('med_morphine', 'support_pain', '盐酸吗啡注射液（强效阿片类镇痛）', 12, 6, ['opioid'], '急性心梗剧痛/肺水肿（急腹症未确诊及意识障碍呼吸抑制者禁用！）'),
  mkMed('med_acetaminophen', 'support_pain', '对乙酰氨基酚（扑热息痛 · 安全退热止痛）', 8, 0, ['antipyretic'], '登革热、基孔肯雅热（未排登革前）、水痘及出血热唯一推荐安全退热药（不伤血小板、无瑞氏风险）'),
  mkMed('med_nsaid_pain', 'support_pain', '布洛芬 / 阿司匹林等 NSAIDs（解热镇痛）', 10, 0, ['nsaid'], '常规退热止痛（活动性溃疡出血、登革热/出血热、水痘禁用！）'),
  mkMed('med_isolation_order', 'support_pain', '传染病分级防护隔离（负压/空气/防蚊）+ 网络直报', 0, 95, ['isolation'], '医用防护服/N95/负压过滤或防蚊隔离耗材¥95，阻断院内交叉传播与暴发'),
  mkMed('med_diazepam', 'support_pain', '地西泮 / 咪达唑仑（镇静抗惊厥）', 16, 12, ['sedative'], '癫痫持续状态一线止惊及气管插管镇静'),
  mkMed('med_naloxone', 'support_pain', '盐酸纳洛酮注射液（阿片/酒精中毒催醒）', 26, 8, ['antidote'], '阿片类过量呼吸抑制及急性酒精中毒特异性拮抗剂'),
  mkMed('med_npo', 'support_pain', '禁食水 (NPO) + 多参数心电监护（12h）', 0, 56, ['support'], '北京市心电监护费¥36 + 一次性五导联电极片耗材¥20'),
  mkMed('med_ng_foley', 'support_pain', '持续胃肠减压 + 留置导尿记24h出入量', 45, 72, ['support'], '肠梗阻/胰腺炎/休克精准监测每小时尿量（胃管+导尿包耗材¥72）')
];

// ==================== 3. 完整 ABCDE 急危重症抢救处置字典（4大类，24项） ====================
window.ClinSim.RESCUE_CATEGORIES = [
  { id: 'ab_airway', name: 'A/B 气道与呼吸' },
  { id: 'c_circ', name: 'C 循环与心肺复苏' },
  { id: 'blood_hemo', name: '输血与紧急止血' },
  { id: 'de_icu', name: 'D/E 重症·中毒与绿道' }
];

function mkRescue(id, cat, name, serviceCost, drugCost, consumableCost, timeMin, desc) {
  return { id, cat, name, serviceCost, drugCost, consumableCost, cost: serviceCost + drugCost + consumableCost, timeMin, desc };
}

window.ClinSim.RESCUE_ACTIONS = [
  // A/B 气道与呼吸支持 (6项)
  mkRescue('rescue_o2', 'ab_airway', '高流量储氧面罩吸氧（急诊给氧）', 16, 0, 22, 2, '北京市吸氧费(约¥4/h×4h) + 一次性储氧面罩及湿化瓶耗材¥22'),
  mkRescue('rescue_hfnc', 'ab_airway', '经鼻高流量湿化氧疗 (HFNC)', 48, 0, 145, 3, 'Ⅰ型呼衰/重症肺炎高流量恒温给氧（专用加热管路+鼻塞耗材¥145）'),
  mkRescue('rescue_niv', 'ab_airway', '无创正压通气 (BiPAP / CPAP 呼吸机)', 95, 0, 165, 4, 'AECOPD Ⅱ型呼衰及急性心源性肺水肿首选（无创面罩管路耗材¥165）'),
  mkRescue('rescue_intubate', 'ab_airway', '经口气管插管术 + 有创呼吸机辅助通气', 210, 25, 165, 5, '北京市气管插管术¥210 + 镇静肌松药¥25 + 一次性气管导管/呼吸机管路¥165'),
  mkRescue('rescue_cricothyroid', 'ab_airway', '紧急环甲膜穿刺 / 床旁气管切开', 280, 15, 195, 4, '急性喉头水肿/窒息无法插管时的救命气道建立（环甲膜穿刺套件¥195）'),
  mkRescue('rescue_chest_tube', 'ab_airway', '张力性气胸穿刺排气 / 胸腔闭式引流术', 260, 15, 220, 5, '张力性气胸/大量血气胸立即减压（胸腔闭式引流管+水封瓶耗材¥220）'),

  // C 循环与心肺复苏 (7项)
  mkRescue('rescue_iv', 'c_circ', '建立双路大口径静脉通路 + 乳酸林格液快速扩容', 36, 18, 48, 3, '急诊留置针穿刺×2 + 平衡晶体液¥18 + 留置针/加压输液耗材¥48'),
  mkRescue('rescue_defib', 'c_circ', '非同步电除颤 (200J) + 持续心肺复苏 (CPR)', 160, 0, 65, 3, '室颤/无脉室速致命心律失常核心救命措施（除颤¥40+CPR¥120+电极片¥65）'),
  mkRescue('rescue_cardioversion', 'c_circ', '同步直流电复律 (转复血流动力学不稳定室速/房颤)', 65, 20, 65, 3, '伴休克/心绞痛的快速性心律失常紧急复律（含镇静药+电极片耗材）'),
  mkRescue('rescue_epi', 'c_circ', '静推肾上腺素 / 胺碘酮（心肺复苏抢救用药）', 15, 38, 12, 2, '心跳骤停或恶性室性心律失常抢救用药（静推费+药品+注射器耗材）'),
  mkRescue('rescue_vasopressor', 'c_circ', '去甲肾上腺素 / 多巴胺微泵持续升压', 25, 42, 35, 3, '感染性/心源性/过敏性休克维持平均动脉压 MAP ≥ 65 mmHg'),
  mkRescue('rescue_cvc', 'c_circ', '深静脉穿刺置管术 (CVC) + 中心静脉压监测', 240, 15, 260, 6, '颈内/股静脉置管，满足大剂量血管活性药输注与容量评估（单/双腔导管包¥260）'),
  mkRescue('rescue_temp_pacer', 'c_circ', '床旁经皮/临时心脏起搏器置入', 680, 15, 1150, 8, '急性下壁心梗并发三度房室传导阻滞、阿斯综合征救命措施（起搏电极耗材¥1150）'),

  // 输血与紧急止血 (4项)
  mkRescue('rescue_blood', 'blood_hemo', '交叉配血 + 紧急输注悬浮红细胞 (2U)', 95, 420, 45, 5, '北京血站悬浮红细胞2U(¥210×2=¥420) + 储血配血输血费¥95 + 输血器¥45'),
  mkRescue('rescue_ffp_plt', 'blood_hemo', '输注新鲜冰冻血浆 (FFP 400mL) + 冷沉淀', 85, 360, 45, 5, '大量失血、DIC及肝衰凝血障碍补充凝血因子（北京血站供应价参考）'),
  mkRescue('rescue_sengstaken', 'blood_hemo', '三腔二囊管压迫止血术', 180, 10, 210, 6, '食管胃底静脉曲张破裂喷射状大出血、药物无效时的紧急压迫止血'),
  mkRescue('rescue_trauma_hemo', 'blood_hemo', '创伤加压止血 / 止血带 + 骨盆兜固定', 65, 0, 135, 3, '严重外伤活动性动脉出血及骨盆骨折失血性休克院前/急诊控制'),

  // D/E 重症、中毒与多学科绿色通道 (7项)
  mkRescue('rescue_lavage', 'de_icu', '急诊电动洗胃术 + 活性炭胃内注入', 110, 25, 85, 6, '口服农药/药物中毒 1~6 小时内清除胃内未吸收毒物（一次性洗胃管耗材¥85）'),
  mkRescue('rescue_pericardio', 'de_icu', '超声引导下紧急心包穿刺引流术', 320, 15, 240, 6, '急性心包填塞（Beck三联征）救命减压措施'),
  mkRescue('rescue_icp', 'de_icu', '紧急降颅压组合（床头抬高30°+甘露醇+过度通气）', 45, 28, 30, 3, '脑疝/重度颅高压抢救措施'),
  mkRescue('rescue_crrt', 'de_icu', '床旁持续肾脏替代治疗 (CRRT / 急诊透析)', 950, 180, 1650, 10, '难治性高钾、重度酸中毒、急性肾衰无尿或毒物清除（血滤器+管路耗材¥1650）'),
  mkRescue('rescue_pci_green', 'de_icu', '启动胸痛中心急诊 PCI 绿色通道（导管室待命）', 120, 0, 0, 2, 'STEMI 确诊后立即一键绕行急诊直通导管室，力争 D-to-B < 90 分钟'),
  mkRescue('rescue_stroke_mdt', 'de_icu', '启动卒中中心 / 创伤 MDT 紧急绿色通道', 120, 0, 0, 2, '神经科/介入/外科/麻醉科多学科 5 分钟内集结'),
  mkRescue('rescue_bio_isolation', 'de_icu', '启动最高级生物安全防护 + 负压转运舱隔离 + 上报 CDC', 0, 0, 280, 4, '埃博拉、肺鼠疫等烈性传染病第一时间切断传播链（三级防护耗材¥280）'),
  mkRescue('rescue_prone_o2', 'ab_airway', '清醒俯卧位通气 + 高流量吸氧指导', 40, 0, 25, 3, '重症新冠/ARDS 沉默性低氧血症显著改善氧合的核心床旁措施'),
  mkRescue('rescue_ecmo', 'de_icu', '启动体外膜肺氧合 (VA/VV-ECMO) 上机支持', 6800, 450, 38500, 15, '难治性心跳骤停/暴发性心肌炎/重度ARDS终极生命支持（膜肺+套包耗材约¥3.85万，极高DRG耗费！）')
];
