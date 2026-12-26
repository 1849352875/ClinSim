window.ClinSim = window.ClinSim || {};

(function () {
  const STORAGE_KEY = 'clinsim_ai_config_v1';

  const PRESETS = {
    deepseek: { baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
    openai: { baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
    siliconflow: { baseUrl: 'https://api.siliconflow.cn/v1', model: 'deepseek-ai/DeepSeek-V3' },
    custom: { baseUrl: '', model: '' }
  };

  function loadConfig() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          mode: parsed.mode || (parsed.enabled && parsed.apiKey ? 'api' : 'offline'),
          preset: parsed.preset || 'deepseek',
          baseUrl: parsed.baseUrl || PRESETS.deepseek.baseUrl,
          model: parsed.model || PRESETS.deepseek.model,
          apiKey: parsed.apiKey || readSessionKey(),
          rememberKey: !!parsed.apiKey
        };
      }
    } catch (_) {}
    return {
      mode: 'offline',
      preset: 'deepseek',
      baseUrl: PRESETS.deepseek.baseUrl,
      model: PRESETS.deepseek.model,
      apiKey: readSessionKey(),
      rememberKey: false
    };
  }

  function readSessionKey(){try{return sessionStorage.getItem(STORAGE_KEY+'_session_key')||'';}catch{return '';}}
  function saveConfig(cfg) {
    const remembered=cfg.rememberKey&&cfg.mode==='api';
    try{if(cfg.mode==='api'&&!remembered&&cfg.apiKey)sessionStorage.setItem(STORAGE_KEY+'_session_key',cfg.apiKey);else sessionStorage.removeItem(STORAGE_KEY+'_session_key');}catch{}
    localStorage.setItem(STORAGE_KEY, JSON.stringify({...cfg,apiKey:remembered?cfg.apiKey:'',rememberKey:remembered}));
  }

  // 构建严格锚定底层病例档案的 System Prompt（同时服务于 API 直连和 DeepSeek 网页端桥接）
  function buildSystemPrompt(caseObj, forWebBridge) {
    const p = caseObj.patient;
    const topicsText = caseObj.interviewTopics
      .map(t => `- 话题ID "${t.id}"（${t.label}）：事实参考 -> "${t.patientReply}"`)
      .join('\n');

    const extraWebRule = forWebBridge
      ? '\n6. 我会把你的回复复制回临床模拟器游戏里，因此请你严格遵守：每次回复末尾另起一行输出 `[UNLOCK: 话题ID]`（如有多个用逗号分隔，例如 `[UNLOCK: pain_detail,associated]`；若医生没问到任何关键话题则输出 `[UNLOCK: none]`）。请先用患者口吻打一声招呼并说出你的初始主诉，等待医生问诊！'
      : '\n6. 每次回复末尾必须单独附带一行机器标签：`[UNLOCK: 话题ID1,话题ID2]`（只填本轮你实际透露出的话题ID；若本轮未触及任何列表内话题则写 `[UNLOCK: none]`）。';

    return [
      '你现在正在扮演一名到医院就诊的真实患者，用于医学生临床问诊（OSCE）训练。请严格遵守以下角色与医学事实档案：',
      `【患者基本信息】姓名：${p.name}，性别：${p.gender}，年龄：${p.age}岁。`,
      `【来院情况】${p.arrival}`,
      `【性格与说话风格】${p.persona}`,
      `【过敏史真相】${p.allergy}`,
      '【可透露的病史与对应话题ID（医生未问到时请勿主动全盘托出，挤牙膏式自然回答）】',
      topicsText,
      '',
      '【严格规则】',
      '1. 始终以第一人称患者口吻自然对话，不要暴露医学专业术语或最终诊断名称（除非患者本人已知既往病史）。',
      '2. 只按话题脚本回答，未知就说“不清楚”，不得推测症状、检查结果或建议诊疗。',
      '3. 保持简短口语化（每次回复 1~3 句话），符合患者当前不适或紧张的身体状态。',
      '4. 只有当医生问到相关方向时，才透露对应的隐藏病史/症状。',
      '5. 不补写脚本外的病情。',
      extraWebRule
    ].join('\n');
  }

  // 从 AI 文本中解析 [UNLOCK: ...] 标签，并用关键词做兜底扫描
  function parseReplyAndUnlocks(caseObj, rawText, doctorQuestion) {
    let cleanText = (rawText || '').trim();
    const unlockedTopicIds = new Set();

    const tagMatch = cleanText.match(/\[UNLOCK:\s*([^\]]+)\]/i);
    if (tagMatch) {
      const ids = tagMatch[1]
        .split(/[,，\s]+/)
        .map(s => s.trim())
        .filter(s => s && s.toLowerCase() !== 'none');
      ids.forEach(id => {
        if (caseObj.interviewTopics.some(t => t.id === id)) {
          unlockedTopicIds.add(id);
        }
      });
      cleanText = cleanText.replace(/\[UNLOCK:[^\]]*\]/gi, '').trim();
    }

    // 关键词二次扫描（防止网页端/大模型偶尔忘写标签）
    const combined = `${doctorQuestion || ''} ${cleanText}`;
    caseObj.interviewTopics.forEach(topic => {
      if (unlockedTopicIds.has(topic.id)) return;
      const hit = (topic.keywords || []).some(kw => combined.includes(kw));
      if (hit && cleanText.length > 4) {
        unlockedTopicIds.add(topic.id);
      }
    });

    const unlockedSymptomIds = new Set();
    unlockedTopicIds.forEach(tid => {
      const topic = caseObj.interviewTopics.find(t => t.id === tid);
      if (topic && Array.isArray(topic.unlocks)) {
        topic.unlocks.forEach(sid => unlockedSymptomIds.add(sid));
      }
    });

    return {
      reply: cleanText || '（患者点了点头，没有补充更多信息。）',
      unlockedTopicIds: Array.from(unlockedTopicIds),
      unlockedSymptomIds: Array.from(unlockedSymptomIds)
    };
  }

  // 离线模拟问诊引擎
  function askOffline(caseObj, question, askedTopicIds) {
    const q = (question || '').trim();
    const matchedTopics = [];

    caseObj.interviewTopics.forEach(topic => {
      const hit = (topic.keywords || []).some(kw => q.includes(kw));
      if (hit) matchedTopics.push(topic);
    });

    if (matchedTopics.length > 0) {
      const replies = matchedTopics.map(t => t.patientReply);
      const unlockedSymptoms = [];
      matchedTopics.forEach(t => {
        (t.unlocks || []).forEach(s => unlockedSymptoms.push(s));
      });
      return {
        reply: replies.join(' '),
        unlockedTopicIds: matchedTopics.map(t => t.id),
        unlockedSymptomIds: Array.from(new Set(unlockedSymptoms)),
        engine: 'offline'
      };
    }

    // 通用兜底回复（符合患者口吻并给出自然引导）
    const unasked = caseObj.interviewTopics.filter(t => !askedTopicIds.includes(t.id));
    if (q.includes('你好') || q.includes('怎么了') || q.includes('哪里不舒服')) {
      return {
        reply: `医生你好，我就是${caseObj.patient.arrival.split('主诉')[1] || '身体很不舒服'}，您看要不要再细问问我或者给我做个检查？`,
        unlockedTopicIds: [],
        unlockedSymptomIds: [],
        engine: 'offline'
      };
    }

    const fallbackHint = unasked.length > 0
      ? '这个我倒没太注意……医生您要不问问我具体的症状细节、既往病史、用药或者过敏情况？'
      : '这个没有哦，我能想起来的情况基本都跟您说完了，咱们接下来做什么检查呀？';

    return {
      reply: fallbackHint,
      unlockedTopicIds: [],
      unlockedSymptomIds: [],
      engine: 'offline'
    };
  }

  // API 直连模式（OpenAI 兼容接口）
  async function askViaApi(caseObj, chatHistory, question, cfg) {
    const base = (cfg.baseUrl || PRESETS.deepseek.baseUrl).replace(/\/+$/, '');
    const url = `${base}/chat/completions`;
    const messages = [
      { role: 'system', content: buildSystemPrompt(caseObj, false) },
      ...chatHistory
        .filter(m => m.role === 'doctor' || m.role === 'patient')
        .slice(-12)
        .map(m => ({
          role: m.role === 'doctor' ? 'user' : 'assistant',
          content: m.text
        })),
      { role: 'user', content: question }
    ];

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${cfg.apiKey}`
      },
      body: JSON.stringify({
        model: cfg.model || PRESETS.deepseek.model,
        messages,
        temperature: 0.6,
        max_tokens: 300
      })
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`API HTTP ${res.status}: ${errText.slice(0, 120)}`);
    }

    const data = await res.json();
    const rawContent = data?.choices?.[0]?.message?.content || '';
    const parsed = parseReplyAndUnlocks(caseObj, rawContent, question);
    return { ...parsed, engine: 'api' };
  }

  // ==================== 混合诊断 AI 评判引擎（支持离线 / DeepSeek 网页桥接 / API 直连） ====================
  const CASE_RUBRICS = {
    case_stemi_inf: {
      severity: '极危重（危及生命）',
      sevLevel: 'crit',
      primaryAliases: ['下壁心肌梗死', '下壁心梗', '心肌梗死', '急性心梗', 'stemi', 'acs', '急性冠脉综合征'],
      bonusGroups: [
        { label: '合并右室心肌梗死', keys: ['右室', '右心室'] },
        { label: '合并心律失常/室颤/心动过缓', keys: ['室颤', '心律失常', '心动过缓', '传导阻滞'] },
        { label: '合并心源性休克/低血压', keys: ['休克', '低血压', '心衰'] },
        { label: '基础病：高血压', keys: ['高血压'] }
      ]
    },
    case_appendicitis: {
      severity: '中重度（需急诊手术）',
      sevLevel: 'high',
      primaryAliases: ['化脓性阑尾炎', '急性阑尾炎', '阑尾炎'],
      bonusGroups: [
        { label: '阑尾粪石嵌顿', keys: ['粪石'] },
        { label: '局限性/弥漫性腹膜炎或穿孔', keys: ['腹膜炎', '穿孔'] },
        { label: '感染性休克/全身炎症反应', keys: ['休克', '脓毒症', '感染'] }
      ]
    },
    case_pte: {
      severity: '极危重（高危猝死风险）',
      sevLevel: 'crit',
      primaryAliases: ['肺血栓栓塞', '肺栓塞', 'pte', 'pe', '肺动脉栓塞'],
      bonusGroups: [
        { label: '下肢深静脉血栓 (DVT)', keys: ['深静脉血栓', 'dvt', '下肢血栓', '静脉血栓'] },
        { label: '低氧血症 / Ⅰ型呼吸衰竭', keys: ['呼衰', '呼吸衰竭', '低氧'] },
        { label: '梗阻性休克 / 急性肺源性心脏病', keys: ['休克', '肺动脉高压', '右心衰', '肺心病'] },
        { label: '术后卧床高危因素', keys: ['术后', '膝关节'] }
      ]
    },
    case_ugib: {
      severity: '危重（失血性休克风险）',
      sevLevel: 'crit',
      primaryAliases: ['上消化道出血', '消化道出血', '十二指肠溃疡', '消化性溃疡'],
      bonusGroups: [
        { label: '明确十二指肠球部溃疡病因', keys: ['十二指肠', '溃疡'] },
        { label: '失血性贫血 / 失血性休克', keys: ['贫血', '休克', '失血'] },
        { label: 'NSAIDs/药物相关性黏膜损伤', keys: ['nsaid', '布洛芬', '阿司匹林', '药物'] }
      ]
    },
    case_dka: {
      severity: '极危重（ICU 监护指征）',
      sevLevel: 'crit',
      primaryAliases: ['糖尿病酮症酸中毒', '酮症酸中毒', 'dka'],
      bonusGroups: [
        { label: '1型糖尿病基础病', keys: ['1型糖尿病', 'i型糖尿病', '糖尿病'] },
        { label: '合并感染诱因', keys: ['感染', '感冒', '肺炎'] },
        { label: '重度代谢性酸中毒 / 脱水 / 电解质紊乱', keys: ['代酸', '代谢性酸中毒', '脱水', '低钾', '低钠', '休克', '昏迷'] }
      ]
    }
  };

  function evaluateDiagnosisOffline(caseObj, rawDiagText, selectedDropdownId) {
    const gt = caseObj.groundTruth;
    const text = (rawDiagText || '').trim();
    const lower = text.toLowerCase();
    const rubric = caseObj.diagnosisRubric || CASE_RUBRICS[caseObj.id] || {
      severity: '中重度',
      sevLevel: 'high',
      primaryAliases: gt.diagnosisName.toLowerCase().replace(/[()（）]/g, ' ').split(/\s+/).filter(w => w.length >= 2),
      bonusGroups: []
    };

    const dropdownHit = selectedDropdownId && selectedDropdownId === gt.diagnosisId;
    const textPrimaryHit = text.length >= 2 && (
      lower.includes(gt.diagnosisName.toLowerCase()) ||
      rubric.primaryAliases.some(a => lower.includes(a))
    );

    const isValid = text.length > 0 ? textPrimaryHit : dropdownHit;

    // 识别写出的并发症/合并症加分项
    const matchedBonus = [];
    const missedBonus = [];
    rubric.bonusGroups.forEach(g => {
      if (g.keys.some(k => lower.includes(k))) matchedBonus.push(g.label);
      else missedBonus.push(g.label);
    });

    // 检测是否胡乱堆砌明显不相关/已排除诊断（过度混合诊断惩罚）
    const wrongMixed = [];
    (caseObj.differentialPool || []).forEach(d => {
      if (d.id === gt.diagnosisId) return;
      const shortNames = d.name.replace(/[()（）]/g, ' ').split(/[\/\s]+/).filter(w => w.length >= 3);
      if (shortNames.some(w => lower.includes(w.toLowerCase()))) {
        wrongMixed.push(d.name);
      }
    });

    let score = 0;
    if (isValid) {
      score = 30;
      score += Math.min(5, matchedBonus.length * 3);
      score -= Math.min(10, wrongMixed.length * 5);
    } else if (matchedBonus.length > 0) {
      score = Math.min(10, matchedBonus.length * 4);
    }
    score = Math.max(0, Math.min(35, score));

    let comment = '';
    if (!text && !dropdownHit) {
      comment = '未填写有效诊断，临床诊断判定为无效。';
    } else if (isValid) {
      comment = `核心主要诊断有效且准确！该病例临床严重程度为【${rubric.severity}】。` +
        (matchedBonus.length > 0 ? `你成功补充了关键并发症/合并症（${matchedBonus.join('、')}），体现了优秀的整体临床思维。` : '建议临床书写完整诊断时进一步补充并发症、危险分层及基础病。') +
        (wrongMixed.length > 0 ? ` 但诊断中混入了无关/已排除疾病（${wrongMixed.join('、')}），已酌情扣分。` : '');
    } else {
      comment = `混合诊断未命中核心主要诊断「${gt.diagnosisName}」，判定为无效/误诊。该病例实际严重程度为【${rubric.severity}】，漏诊主因可能造成严重临床后果。`;
    }

    return {
      isValid,
      score,
      severity: rubric.severity,
      sevLevel: rubric.sevLevel,
      matchedBonus,
      missedBonus,
      wrongMixed,
      comment,
      engine: 'offline'
    };
  }

  function buildJudgePrompt(caseObj, playerDiagText, sessionSummary) {
    const gt = caseObj.groundTruth;
    return [
      '仅依据本站材料给出结构化教学评语，不打分，不改变规则判定。',
      '',
      `【真实病例真相】`,
      `- 患者：${caseObj.patient.name}（${caseObj.patient.gender}，${caseObj.patient.age}岁）`,
      `- 标准主要诊断：${gt.diagnosisName}`,
      `- 关键临床线索：${caseObj.symptoms.map(s => s.name).join('；')}`,
      `- 考生已开检查：${sessionSummary.exams.join('、') || '无'}`,
      `- 考生已开医嘱：${sessionSummary.meds.join('、') || '无'}`,
      '',
      `【考生提交的混合诊断】`,
      `"${playerDiagText || '（未填写）'}"`,
      '',
      '【请严格按以下 JSON 格式输出评判结果（不要输出多余解释）】',
      '{"comment":"简短点评","evidence":"病例依据","review":"复习重点"}'
    ].join('\n');
  }

  function parseJudgeJson(rawText, fallbackEval) {
    try {
      const m = (rawText || '').match(/\{[\s\S]*\}/);
      if (!m) throw new Error('未找到JSON');
      const obj = JSON.parse(m[0]);
      return {
        ...fallbackEval,
        comment:[obj.comment,obj.evidence,obj.review].filter(x=>typeof x==='string').join(' · ').slice(0,400)||'未返回有效评语'
      };
    } catch (_) {
      return {
        ...fallbackEval,
        comment: rawText ? `【AI 主考官评语】${rawText.slice(0, 260)}` : fallbackEval.comment,
        engine: 'ai_text'
      };
    }
  }

  async function evaluateDiagnosisViaApi(caseObj, playerDiagText, sessionSummary, cfg, fallbackEval) {
    const base = (cfg.baseUrl || PRESETS.deepseek.baseUrl).replace(/\/+$/, '');
    const res = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${cfg.apiKey}`
      },
      body: JSON.stringify({
        model: cfg.model || PRESETS.deepseek.model,
        messages: [{ role: 'user', content: buildJudgePrompt(caseObj, playerDiagText, sessionSummary) }],
        temperature: 0.2,
        max_tokens: 450
      })
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content || '';
    return parseJudgeJson(content, fallbackEval);
  }

  window.ClinSim.AIEngine = {
    PRESETS,
    loadConfig,
    saveConfig,
    buildSystemPrompt,
    parseReplyAndUnlocks,
    askOffline,
    askViaApi,
    evaluateDiagnosisOffline,
    buildJudgePrompt,
    parseJudgeJson,
    evaluateDiagnosisViaApi
  };
})();
