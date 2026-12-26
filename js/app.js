window.ClinSim = window.ClinSim || {};

(function () {
  const { PRICING_POLICY, CLINICAL_MODES, DEPARTMENTS, DISPOSITIONS, EXAM_CATEGORIES, EXAMS, MED_CATEGORIES, MEDICATIONS, RESCUE_CATEGORIES, RESCUE_ACTIONS, DEFAULT_CASES, SPECIAL_CASES, AIEngine, BedsideMonitor } = window.ClinSim;

  const Assessment=window.ClinSim.Assessment;
  const Station = window.ClinSim.Station;
  const strict = () => state.mode === "osce";
  const CAREER_KEY = 'clinsim_career_v1';
  const CUSTOM_CASES_KEY = 'clinsim_custom_cases_v1';
  const THEME_KEY = 'clinsim_theme_v1';

  // ==================== 全局应用状态 ====================
  const state = {
    theme: loadTheme(), // 'light' | 'dark'
    sceneMode: 'emergency', // 'outpatient' | 'emergency' | 'inpatient'
    mode: 'learn', // 'learn' | 'osce'
    deptFilter: 'all',
    cases: [],
    currentCase: null,
    aiConfig: AIEngine.loadConfig(),
    career: loadCareer(),

    // 单局接诊状态
    session: null
  };

  function loadTheme() {
    try {
      const t = localStorage.getItem(THEME_KEY);
      if (t === 'dark' || t === 'light') return t;
    } catch (_) {}
    return 'light';
  }

  function applyTheme(theme) {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', state.theme);
    try { localStorage.setItem(THEME_KEY, state.theme); } catch (_) {}
    const btn = $('btnThemeToggle');
    if (btn) {
      btn.textContent = state.theme === 'dark' ? '☀️ 亮色' : '🌙 暗色';
    }
  }

  function loadCareer() {
    try {
      const raw = localStorage.getItem(CAREER_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return { reputation: 100, drgBalance: 0, solvedCount: 0, solvedIds: [] };
  }

  function saveCareer() {
    localStorage.setItem(CAREER_KEY, JSON.stringify(state.career));
  }

  function loadAllCases() {
    let custom = [];
    try {
      const raw = localStorage.getItem(CUSTOM_CASES_KEY);
      if (raw) custom = JSON.parse(raw);
    } catch (_) {}
    return [...DEFAULT_CASES, ...(SPECIAL_CASES || []), ...custom];
  }

  function saveCustomCase(newCase) {
    let custom = [];
    try {
      const raw = localStorage.getItem(CUSTOM_CASES_KEY);
      if (raw) custom = JSON.parse(raw);
    } catch (_) {}
    const idx = custom.findIndex(c => c.id === newCase.id);
    if (idx >= 0) custom[idx] = newCase;
    else custom.push(newCase);
    localStorage.setItem(CUSTOM_CASES_KEY, JSON.stringify(custom));
    state.cases = loadAllCases();
  }

  // ==================== 工具函数 ====================
  const $ = id => document.getElementById(id);

  function showToast(msg, type = 'info') {
    const box = $('toastContainer');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 220);
    }, 3200);
  }

  async function copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (_) {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    }
  }

  function deptName(deptId) {
    const d = DEPARTMENTS.find(x => x.id === deptId);
    return d ? d.name : deptId;
  }

  // ==================== 初始化单局接诊 ====================
  function startCase(caseId) {
    const c = state.cases.find(x => x.id === caseId) || state.cases[0];
    if (!c) return;
    state.currentCase = c;
    document.body.classList.toggle('exam-live',strict());
    $('caseSelect').value=strict()?String(state.cases.indexOf(c)):c.id;
    $('finalDiagnosisSelect').replaceChildren();
    $('settlementBody').replaceChildren();
    $('caseLibraryList').replaceChildren();
    $('reviewList').replaceChildren();
    $('studyFilters').replaceChildren();
    $('toastContainer').replaceChildren();
    $('chatInput').value='';
    $('chatInput').placeholder=strict()?'输入问诊或沟通内容':'向患者提问（如：哪里痛？持续多久？）';
    $('customDiagnosisInput').placeholder=strict()?'自由填写主诊断及并发症':'选择或输入混合诊断';
    $('rankInput').value='';
    $('dispositionSelect').selectedIndex=strict()?-1:0; $('transferDeptSelect').selectedIndex=strict()?-1:0;
    $('transferDeptSelect').classList.toggle('hidden',!DISPOSITIONS.find(d=>d.id===$('dispositionSelect').value)?.needsDept);
    $('deptFilter').disabled=strict();
    $('btnCaseManager').disabled=strict();
    $('btnSendChat').disabled=false;
    $('btnSubmitCase').disabled=false;

    const initialRevealed = c.symptoms.filter(s => s.revealedBy === 'initial').map(s => s.id);
    const sceneObj = CLINICAL_MODES.find(m => m.id === state.sceneMode) || CLINICAL_MODES[1];
    const triageFee = sceneObj.triageFee;

    state.session = {
      exposure:new Set(),interactions:new Set(), evidence:{}, realSec:0, started:Date.now(), physical: {}, showSteps: strict(), pending: [], warned: false, observations: [],
      elapsedMin: 0,
      hospitalDay: 1,
      vitals: { ...c.patient.initialVitals },
      isCollapsed: false,
      collapseResolved: false,

      hadCollapse: false,

      revealedSymptoms: new Set(initialRevealed),
      recentlyUnlocked: new Set(),
      askedTopics: new Set(),
      allergyAsked: false,

      chatHistory: [
        { role: 'system', text: `【${sceneObj.icon} ${sceneObj.name}】患者【${c.patient.name}】已进入${deptName(c.department)}（首诊/床位医事费 ¥${triageFee}）。${sceneObj.desc}` },
        { role: 'patient', text: `医生您好……我${c.patient.arrival.split('主诉')[1] || '实在太难受了'}，麻烦您快帮我看看！` }
      ],
      lastDoctorQuestion: '',

      orderedExams: [], // { examId, timeMin, result }
      consults: [], // { deptId, text }
      rescues: [], // { rescueId, name, timeMin }
      selectedMeds: new Set(),

      costTriageAndConsult: triageFee,
      costService: 0,
      costDrug: 0,
      costConsumable: 0,

      timeline: [
        { min: 0, text: `[${sceneObj.name}] 接诊 ${c.patient.name}（${c.patient.gender}，${c.patient.age}岁）· 初始费 ¥${triageFee}` }
      ],
      settled: false,
      activeExamCat: strict() ? 'routine_heme' : 'physical',
      examSearch: '',
      activeMedCat: 'cardio',
      medSearch: '',
      activeRescueCat: 'ab_airway',
      rescueSearch: ''
    };

    $('stationTime').textContent='';
    updateTimer();
    recordVitals('接诊');
    $('examSearchInput').value = '';
    $('medSearchInput').value = '';
    $('rescueSearchInput').value = '';
    $('customDiagnosisInput').value = '';

    $('codeBlueBanner').classList.add('hidden');
    $('webBridgePasteBox').classList.add('hidden');
    switchTab('exams');
    renderAll();
  }

  function addTimeline(text) {
    state.session.timeline.unshift({ min: state.session.elapsedMin, text });
  }

  function recordVitals(label) {
    const s = state.session;
    s.observations.push({label, min:s.elapsedMin, ...s.vitals});
  }

  function renderReview(s) {
    const rows = s.observations.map(v => `<tr><td>+${v.min} 分 · ${safeText(v.label)}</td>
      <td>${safeText(v.hr)}</td><td>${safeText(v.sbp)}/${safeText(v.dbp)}</td>
      <td>${safeText(v.spo2)}%</td><td>${safeText(v.rr)}</td><td>${safeText(v.temp)}°C</td></tr>`).join('');
    return `<details class="case-review" open>
      <summary>病程回顾 · ${s.observations.length} 次记录</summary>
      <div style="overflow:auto"><table class="lab-table">
      <thead><tr><th>时间 / 事件</th><th>心率</th><th>血压</th><th>血氧</th><th>呼吸</th><th>体温</th></tr></thead>
      <tbody>${rows}</tbody></table></div>
      <details><summary>按时间查看全部操作（${s.timeline.length}）</summary>
      ${s.timeline.slice().reverse().map(t => '<div>+' + t.min + ' 分 · ' + safeText(t.text) + '</div>').join('')}
      </details></details>`;
  }

  function safeText(value) {
    return String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
  }

  function nextDue(s) {
    return Math.min(...s.pending.map(x => x.timeMin));
  }

  function releaseReports(s) {
    while (nextDue(s) <= s.elapsedMin) {
      const item = s.pending.splice(s.pending.findIndex(x => x.timeMin === nextDue(s)), 1)[0];
      s.orderedExams.unshift(item);
      const critical = item.result.table?.some(r => r.flag === 'CRIT');
      addTimeline((critical ? '🔴 危急值 · ' : '回报 · ') + item.name);
      unlockSymptoms(item.result.unlocks);
      if (critical) {
        const note = '检验科来电 · ' + item.name + ' 有危急值，请查看报告。';
        s.chatHistory.push({role:'system', text:note});
        showToast(note,'danger');
      }
    }
  }

  // 旧病例每回合折算为 5 个游戏分钟。跳时按事件顺序结算。
  function advanceClock(minutes, interruptible = false) {
    const s = state.session;
    if (s.settled || s.grading || !Number.isFinite(minutes)) return;
    const end = s.elapsedMin + minutes;
    const det = state.currentCase.deterioration;
    const offset = CLINICAL_MODES.find(m => m.id === state.sceneMode)?.turnOffset || 0;
    const trigger = det?.triggerMin ?? ((det?.triggerTurn || 6) + offset) * 5;
    do {
      const risk = det && !s.isCollapsed && !s.collapseResolved &&
        !s.selectedMeds.has(det.preventedByMed);
      const eventAt = risk ? Math.max(s.elapsedMin, s.warned ? trigger : trigger - 5) : Infinity;
      s.elapsedMin = Math.min(end, nextDue(s), eventAt);
      releaseReports(s);
      if (s.elapsedMin === eventAt) {
        if (s.elapsedMin >= trigger) {
          s.isCollapsed = s.hadCollapse = true;
          s.collapseAt = s.elapsedMin;
          s.rescueStart = s.rescues.length;
          s.vitals = {...det.collapsedVitals};
          recordVitals('病情突变');
          const note = '🚨 CODE BLUE · ' + (strict()?'生命体征突变，请查看监护仪':det.collapseReason);
          addTimeline(note);
          s.chatHistory.push({role:'system',text:note});
          showToast(note,'danger');
          return;
        }
        s.warned = true;
        const note = '护士提醒 · 患者状态变差，请立即重新评估。';
        addTimeline(note);
        s.chatHistory.push({role:'system',text:note});
        showToast(note,'warn');
        if (interruptible) return;
      }
    } while (s.elapsedMin < end);
  }

  function waitForReport(minutes) {
    const s = state.session;
    if (s.isCollapsed || s.settled || s.grading) return;
    advanceClock(minutes ?? nextDue(s) - s.elapsedMin, true);
    renderAll();
  }

  function executeRescue(rescueId) {
    const s = state.session;
    const c = state.currentCase;
    const action = RESCUE_ACTIONS.find(r => r.id === rescueId);
    if (!action || s.settled || s.grading) return;
    const startedInCrisis = s.isCollapsed;

    s.costService += action.serviceCost;
    s.costDrug += action.drugCost;
    s.costConsumable += action.consumableCost;
    advanceClock(action.timeMin);
    s.rescues.push({ rescueId: action.id, name: action.name, timeMin: s.elapsedMin });
    addTimeline(`🚨 执行抢救：${action.name} (¥${action.cost})`);

    // 检查是否命中全部关键抢救动作
    const det = c.deterioration;
    if (!startedInCrisis && s.isCollapsed) {
      s.rescueStart = s.rescues.length;
      return renderAll();
    }
    if (s.isCollapsed && det && Array.isArray(det.requiredRescue)) {
      const doneIds = new Set(s.rescues.slice(s.rescueStart).map(r => r.rescueId));
      const allMet = det.requiredRescue.every(req => doneIds.has(req));
      if (allMet) {
        s.isCollapsed = false;
        s.collapseResolved = true;
        s.vitals = { ...det.stabilizedVitals };
        addTimeline('✅ 抢救成功！患者生命体征暂时恢复稳定。');
        s.chatHistory.push({ role: 'system', text: '✅ 抢救成功！生命体征已稳住，请抓紧完成确诊与后续专科处置。' });
        showToast('🎉 抢救成功！患者生命体征恢复稳定！', 'success');
      } else {
        showToast(`已执行【${action.name}】，患者仍未完全脱离危险，请配合其他抢救措施！`, 'warn');
      }
    } else {
      // 非崩溃状态下，急救/支持措施实时驱动生命体征变化（立即反映在监护仪波形上）
      const v = s.vitals;
      if (rescueId === 'rescue_o2' || rescueId === 'rescue_hfnc' || rescueId === 'rescue_niv' || rescueId === 'rescue_prone_o2') {
        v.spo2 = Math.min(99, v.spo2 + (rescueId === 'rescue_o2' ? 5 : 8));
        if (v.rr > 20) v.rr = Math.max(18, v.rr - 4);
        if (v.hr > 105) v.hr = Math.max(92, v.hr - 6);
      } else if (rescueId === 'rescue_intubate') {
        v.spo2 = Math.min(99, Math.max(96, v.spo2 + 12));
        v.rr = 16; // 有创呼吸机机控呼吸频率
      } else if (rescueId === 'rescue_iv' || rescueId === 'rescue_blood' || rescueId === 'rescue_vasopressor') {
        v.sbp = Math.min(126, v.sbp + (rescueId === 'rescue_vasopressor' ? 18 : 12));
        v.dbp = Math.min(80, v.dbp + 8);
        if (v.hr > 105) v.hr = Math.max(88, v.hr - 10);
      } else if (rescueId === 'rescue_temp_pacer' && v.hr < 65) {
        v.hr = 70;
      }
      showToast(`已执行急救支持：${action.name}，生命体征已实时更新！`, 'info');
    }

    recordVitals(action.name);
    renderAll();
  }

  // ==================== 症状解锁助手 ====================
  function unlockSymptoms(symIds) {
    const s = state.session;
    const c = state.currentCase;
    const newlyUnlocked = [];
    (symIds || []).forEach(id => {
      if (!s.revealedSymptoms.has(id)) {
        const symObj = c.symptoms.find(x => x.id === id);
        if (symObj) {
          s.revealedSymptoms.add(id);
          s.recentlyUnlocked.add(id);
          newlyUnlocked.push(symObj);
          if (symObj.category === '过敏史') s.allergyAsked = true;
        }
      }
    });
    if (!strict() && newlyUnlocked.length > 0) {
      const names = newlyUnlocked.map(x => x.name).join('、');
      showToast(`✨ 解锁临床线索：${names}`, newlyUnlocked.some(x => x.isCritical) ? 'warn' : 'success');
      setTimeout(() => {
        newlyUnlocked.forEach(x => s.recentlyUnlocked.delete(x.id));
      }, 1000);
    }
    return newlyUnlocked;
  }

  // ==================== 住院医模式：推进次日查房（动态评估医嘱疗效） ====================
  function advanceWardDay() {
    const s = state.session;
    const c = state.currentCase;
    const gt = c.groundTruth;
    if (s.settled || s.grading || s.isCollapsed || state.sceneMode !== 'inpatient') return;

    const target = Math.max(s.hospitalDay, Math.floor(s.elapsedMin / 1440) + 1) * 1440;
    advanceClock(Math.max(0,target - s.elapsedMin), true);
    if (s.isCollapsed || s.elapsedMin < target) return renderAll();
    s.hospitalDay += 1;
    s.costTriageAndConsult += PRICING_POLICY.inpatientDailyBedAndCare;


    const hitContras = (gt.contraindicatedMeds || []).filter(cm => s.selectedMeds.has(cm.id));
    const reqHit = gt.requiredMeds.filter(id => s.selectedMeds.has(id)).length;
    const reqRatio = reqHit / Math.max(1, gt.requiredMeds.length);
    const v = s.vitals;

    let note = '';
    if (hitContras.length > 0) {
      // 使用了禁忌药导致次日查房病情明显恶化
      v.hr = Math.min(148, v.hr + 16);
      v.sbp = Math.max(76, v.sbp - 16);
      v.dbp = Math.max(46, v.dbp - 10);
      v.spo2 = Math.max(82, v.spo2 - 5);
      note = `🚨 住院第 ${s.hospitalDay} 天查房警报：疑似医嘱存在用药禁忌（${hitContras.map(x => x.reason).join('；')}），患者昨夜病情恶化、生命体征不稳，请立即核查医嘱！`;
      if(!strict())showToast(note, 'danger');
    } else if (reqRatio >= 0.5) {
      // 核心治疗到位，生命体征稳步改善
      if (v.temp > 37.0) v.temp = Math.max(36.7, Number((v.temp - 0.7).toFixed(1)));
      if (v.hr > 90) v.hr = Math.max(78, v.hr - 12);
      if (v.hr < 60 && v.hr > 0) v.hr = Math.min(68, v.hr + 8);
      if (v.sbp < 110) { v.sbp = Math.min(118, v.sbp + 10); v.dbp = Math.min(76, v.dbp + 6); }
      if (v.spo2 < 97) v.spo2 = Math.min(98, v.spo2 + 4);
      if (v.rr > 20) v.rr = Math.max(18, v.rr - 4);
      note = `✅ 住院第 ${s.hospitalDay} 天晨间查房：治疗方案对症有效！患者体温降至 ${v.temp.toFixed(1)}°C，HR ${v.hr}，BP ${v.sbp}/${v.dbp}，SpO₂ ${v.spo2}%，症状明显缓解（床位护理费 +¥${PRICING_POLICY.inpatientDailyBedAndCare}）。`;
      if(!strict())showToast(`住院第 ${s.hospitalDay} 天查房：患者病情好转！`, 'success');
    } else {
      // 未下关键治疗医嘱，病情迁延加重
      v.temp = Math.min(40.3, Number((v.temp + 0.3).toFixed(1)));
      v.hr = Math.min(138, v.hr + 8);
      v.spo2 = Math.max(84, v.spo2 - 3);
      note = `⚠ 住院第 ${s.hospitalDay} 天查房：尚未开具核心对因治疗医嘱，患者症状持续未缓解，生命体征有恶化趋势（床位护理费 +¥${PRICING_POLICY.inpatientDailyBedAndCare}）。`;
      if(!strict())showToast(`住院第 ${s.hospitalDay} 天：缺少核心治疗，病情未控！`, 'warn');
    }

    if(strict())note='查房 · 第 '+s.hospitalDay+' 天，HR '+v.hr+'，BP '+v.sbp+'/'+v.dbp+'，SpO₂ '+v.spo2+'%';
    recordVitals('第 ' + s.hospitalDay + ' 天查房');
    s.chatHistory.push({ role: 'system', text: note });
    addTimeline(`🛏️ 住院第 ${s.hospitalDay} 天查房 (+¥${PRICING_POLICY.inpatientDailyBedAndCare})`);
    renderAll();
  }

  // ==================== 问诊交互（支持三模式） ====================
  async function handleDoctorQuestion(questionText) {
    const q = questionText.trim();
    if (!q || state.session.settled || state.session.grading) return;

    const s = state.session;
    const c = state.currentCase;
    Station.communicate(s,q);
    s.lastDoctorQuestion = q;
    if (s.evidence['过敏史']) s.allergyAsked = true;

    s.chatHistory.push({ role: 'doctor', text: q });
    $('chatInput').value = '';
    renderChat();

    const mode = strict()?'offline':state.aiConfig.mode;

    // 模式 2：DeepSeek 网页端桥接模式
    if (mode === 'web_bridge') {
      const copied = await copyToClipboard(q);
      if (s !== state.session || s.settled || s.grading) return;
      $('webBridgePasteBox').classList.remove('hidden');
      $('webBridgeReplyInput').focus();
      showToast(
        copied
          ? '已自动复制你的提问！请去 DeepSeek 网页端粘贴发送，再把回复贴回下方框中。'
          : '请将你的提问发给 DeepSeek 网页端，再把回复贴回下方框中。',
        'info'
      );
      addTimeline(`问诊（网页端桥接）：${q.slice(0, 22)}`);
      renderTimeline();
      return;
    }

    // 模式 3：API 直连模式
    if (mode === 'api' && state.aiConfig.apiKey) {
      $('btnSendChat').disabled = true;
      $('btnSendChat').textContent = '回复中...';
      try {
        const res = Station.script(c,q,await AIEngine.askViaApi(c, s.chatHistory, q, state.aiConfig));
        if (s !== state.session || s.settled || s.grading) return;
        res.unlockedTopicIds.forEach(id => s.askedTopics.add(id));
        s.chatHistory.push({ role: 'patient', text: res.reply });
        unlockSymptoms(res.unlockedSymptomIds);
        advanceClock(2);
        addTimeline(`AI问诊：${q.slice(0, 18)}`);
      } catch (err) {
        if (s !== state.session || s.settled || s.grading) return;
        showToast(`API 调用失败，已自动降级为离线模拟：${err.message}`, 'warn');
        const fallback = Station.script(c,q);
        fallback.unlockedTopicIds.forEach(id => s.askedTopics.add(id));
        s.chatHistory.push({ role: 'patient', text: fallback.reply });
        unlockSymptoms(fallback.unlockedSymptomIds);
        advanceClock(2);
      } finally {
        $('btnSendChat').disabled = false;
        $('btnSendChat').textContent = '提问';
      }
      renderAll();
      return;
    }

    // 模式 1：离线模拟模式
    const res = strict()? Station.script(c,q) : AIEngine.askOffline(c, q, Array.from(s.askedTopics));
    res.unlockedTopicIds.forEach(id => s.askedTopics.add(id));
    s.chatHistory.push({ role: 'patient', text: res.reply });
    unlockSymptoms(res.unlockedSymptomIds);
    advanceClock(2);
    addTimeline(`问诊：${q.slice(0, 18)}`);
    renderAll();
  }

  function handleWebBridgeReply() {
    if(strict()) return;
    const raw = $('webBridgeReplyInput').value.trim();
    if (!raw || state.session.settled || state.session.grading) return;
    const s = state.session;
    const c = state.currentCase;

    const parsed = Station.script(c,s.lastDoctorQuestion,AIEngine.parseReplyAndUnlocks(c, raw, s.lastDoctorQuestion));
    parsed.unlockedTopicIds.forEach(id => s.askedTopics.add(id));
    s.chatHistory.push({ role: 'patient', text: parsed.reply });
    if ( (s.lastDoctorQuestion || '').includes('过敏')) {
      s.allergyAsked = true;
    }
    unlockSymptoms(parsed.unlockedSymptomIds);
    $('webBridgeReplyInput').value = '';
    advanceClock(2);
    renderAll();
  }

  // ==================== 开具检查 ====================
  function orderExam(examId) {
    const s = state.session;
    const c = state.currentCase;
    if (s.settled || s.grading) return;
    if (s.pending.some(e => e.examId === examId)) return;

    const exam = EXAMS.find(e => e.id === examId);
    if (!exam || (strict() && exam.cat==='physical')) return;

    const repeat = s.orderedExams.filter(e => e.examId === examId).length;
    const customRes = c.repeatResults?.[examId]?.[repeat - 1] ?? c.examResults[examId] ?? {
      summary: '本病例未模拟该项结果，不能据此判断正常或排除疾病。', unlocks: []
    };

    s.costService += exam.serviceCost;
    s.costDrug += exam.drugCost;
    s.costConsumable += exam.consumableCost;
    s.pending.push({
      repeat, orderedAt: s.elapsedMin,
      fixed: repeat > 0 && !c.repeatResults?.[examId]?.[repeat - 1],
      examId: exam.id,
      name: exam.name,
      cost: exam.cost,
      serviceCost: exam.serviceCost,
      drugCost: exam.drugCost,
      consumableCost: exam.consumableCost,
      timeMin: s.elapsedMin + exam.timeMin,
      result: strict() && customRes.summary ? {...customRes,summary:customRes.summary.split(/提示|确诊|诊断：|排除|符合|建议|考虑|严禁/)[0].replace(/[（，；]$/,"")} : customRes
    });

    addTimeline(`开具检查：${exam.name} (¥${exam.cost})`);
    releaseReports(s);
    renderAll();
  }

  // ==================== 多科会诊 ====================
  function requestConsult(deptId) {
    const s = state.session;
    const c = state.currentCase;
    if (s.settled || s.grading) return;
    if (s.consults.some(x => x.deptId === deptId)) {
      showToast('已请过该科室会诊，请查看下方会诊记录。', 'info');
      return;
    }

    const reply = strict() ? '已接诊。会诊时 HR '+s.vitals.hr+'，BP '+s.vitals.sbp+'/'+s.vitals.dbp+'，SpO₂ '+s.vitals.spo2+'%。已阅 '+s.orderedExams.length+' 份报告，专科意见封存至结案。' : (c.consultResponses && c.consultResponses[deptId]) ||
      `【${deptName(deptId)}会诊】已阅病历，目前该患者主要表现暂非我科典型首选指征，建议结合核心阳性体征与检查结果进一步排查。`;

    s.costTriageAndConsult += PRICING_POLICY.consultFee;
    advanceClock(5);
    s.consults.unshift({ deptId, deptTitle: deptName(deptId), text: reply, timeMin: s.elapsedMin });
    addTimeline(`邀请${deptName(deptId)}急会诊 (¥${PRICING_POLICY.consultFee})`);
    showToast(`${deptName(deptId)}主治医师已回复会诊意见！`, 'info');
    renderAll();
  }

  // ==================== 药品勾选与实时禁忌提醒（仅学习模式） ====================
  function toggleMedication(medId) {
    const s = state.session;
    if (s.settled || s.grading) return;
    const med = MEDICATIONS.find(m => m.id === medId);
    if (!med) return;

    if (s.selectedMeds.has(medId)) {
      s.selectedMeds.delete(medId);
      s.costDrug -= med.drugCost;
      s.costConsumable -= med.consumableCost;
    } else {
      s.selectedMeds.add(medId);
      Assessment.medication(s,medId);
      s.costDrug += med.drugCost;
      s.costConsumable += med.consumableCost;
    }
    addTimeline((s.selectedMeds.has(medId) ? '启用医嘱 · ' : '撤销医嘱 · ') + med.name);
    renderTimeline();
    renderOrders();
    renderDrg();
  }

  // ==================== 结案评分（OSCE + AI 混合诊断评判 + DRG + 复盘） ====================
  async function submitCase() {
    if (state.session.settled) return openModal('modalSettlement');
    if (state.session.grading) return;
    const s = state.session;
    const c = state.currentCase;
    const gt = c.groundTruth;

    if (s.isCollapsed) {
      showToast('⚠ 患者正处于危急抢救状态，请先在“抢救处置”稳定生命体征！', 'danger');
      switchTab('rescue');
      return;
    }

    // 1. 获取玩家输入的混合诊断（自由文本优先，为空时回退到下拉框所选固定诊断）
    if(strict()&&!$('customDiagnosisInput').value.trim())return showToast('请填写主诊断','warn');
    if (s.pending.length && !confirm('仍有 ' + s.pending.length + ' 项未回报。结案后保留费用，未回报项目不计检查得分。继续结案？')) return;
    updateTimer();
    const selId = state.mode === 'learn' ? $('finalDiagnosisSelect').value : '';
    const foundDropdown = c.differentialPool.find(d => d.id === selId);
    const rawMixedText = $('customDiagnosisInput').value.trim();
    const chosenDiagName = rawMixedText || (foundDropdown ? foundDropdown.name : '未填写');

    const sessionSummary = {
      exams: s.orderedExams.map(e => e.name),
      meds: Array.from(s.selectedMeds).map(id => MEDICATIONS.find(m => m.id === id)?.name || id)
    };

    // 2. AI 评判混合诊断（离线引擎即时得出基准，若为 API 模式则调用大模型主考官深度评判）
    let diagEval = AIEngine.evaluateDiagnosisOffline(c, chosenDiagName, selId);

    if (!strict() && state.aiConfig.mode === 'api' && state.aiConfig.apiKey) {
      s.grading = true;
      const btn = $('btnSubmitCase');
      btn.disabled = true;
      btn.textContent = 'AI 主考官正在评判混合诊断...';
      try {
        const advice = await AIEngine.evaluateDiagnosisViaApi(c, chosenDiagName, sessionSummary, state.aiConfig, diagEval);
        diagEval.comment += ' · AI 补充评语 '+advice.comment;
      } catch (err) {
        showToast(`AI 主考官连接失败，已使用本地临床评判引擎：${err.message}`, 'warn');
      } finally {
        s.grading = false;
        btn.disabled = false;
        if(s===state.session)btn.textContent = '确认诊断并结案';
      }
    }

    if (s !== state.session || s.settled || s.isCollapsed) return;
    let diagCorrect = diagEval.isValid;

    // 3. OSCE 临床评分（满分 100）
    let osceScore = 0;
    const osceDetails = [];

    // (a) 诊断 35 分（由混合诊断评判引擎给分）
    osceScore += diagEval.score;
    if (diagCorrect) {
      osceDetails.push(`✅ 混合诊断有效（+${diagEval.score}/35分）：你提交了「${chosenDiagName}」（标准主诊断：${gt.diagnosisName}）`);
    } else {
      osceDetails.push(`❌ 诊断无效/偏离核心（+${diagEval.score}/35分）：你提交了「${chosenDiagName}」，实际核心诊断为「${gt.diagnosisName}」`);
    }

    // (b) 关键问诊与症状发现 20 分
    const totalSyms = c.symptoms.length;
    const foundSyms = s.revealedSymptoms.size;
    const symScore = Math.round((foundSyms / totalSyms) * 20);
    osceScore += symScore;
    osceDetails.push(`📋 临床线索与病史采集（+${symScore}/20分）：发现 ${foundSyms}/${totalSyms} 项关键线索`);

    // (c) 关键检查命中 20 分
    const orderedIds = new Set(s.orderedExams.map(e => e.examId));
    if(!strict()&&Station.config(c).key.every(k=>s.physical[k]))gt.requiredExams.filter(k=>k.startsWith('pe_')).forEach(k=>orderedIds.add(k));
    const reqHit = gt.requiredExams.filter(id => orderedIds.has(id)).length;
    const examScore = gt.requiredExams.length ? Math.round((reqHit / gt.requiredExams.length) * 20) : 20;
    osceScore += examScore;
    const missedExams = gt.requiredExams
      .filter(id => !orderedIds.has(id))
      .map(id => EXAMS.find(e => e.id === id)?.name || id);
    osceDetails.push(
      missedExams.length === 0
        ? `✅ 核心确诊检查全部到位（+20/20分）`
        : `⚠ 核心检查得分（+${examScore}/20分），遗漏：${missedExams.join('、')}`
    );

    // (d) 治疗用药 15 分 & 禁忌重罚
    const medHit = gt.requiredMeds.filter(id => s.selectedMeds.has(id)).length;
    let medScore = Math.round((medHit / Math.max(1, gt.requiredMeds.length)) * 15);
    const hitContras = (gt.contraindicatedMeds || []).filter(cm => s.selectedMeds.has(cm.id));
    if (hitContras.length > 0) {
      medScore = Math.max(-20, medScore - hitContras.length * 20);
      hitContras.forEach(cm => {
        const mName = MEDICATIONS.find(m => m.id === cm.id)?.name || cm.id;
        osceDetails.push(`🚨 严重用药禁忌（-20分）：使用了【${mName}】—— ${cm.reason}`);
      });
    } else {
      osceDetails.push(`💊 核心治疗医嘱（+${medScore}/15分）：命中 ${medHit}/${gt.requiredMeds.length} 项核心医嘱`);
    }
    osceScore += medScore;

    // (e) 去向与转科合理性 10 分
    const chosenDisp = $('dispositionSelect').value;
    const chosenTransfer = $('transferDeptSelect').value;
    const dispOk =
      chosenDisp === gt.idealDisposition &&
      (chosenDisp !== 'transfer_dept' || chosenTransfer === gt.idealDepartment);
    if (dispOk) {
      osceScore += 10;
      osceDetails.push(`🏥 患者去向与专科转诊完全合理（+10/10分）`);
    } else {
      osceDetails.push(`⚠ 去向/转科欠佳（+0/10分）：建议「${DISPOSITIONS.find(d => d.id === gt.idealDisposition)?.name}」${gt.idealDisposition === 'transfer_dept' ? ` → ${deptName(gt.idealDepartment)}` : ''}`);
    }

    // 抢救表现说明
    if (s.hadCollapse) {
      osceDetails.push(`🚨 病程中发生高危崩溃，你已成功实施抢救稳住生命体征（检查仅提供线索，不会阻止病程演进）`);
    }

    osceScore = Math.max(0, Math.min(100, osceScore));

    // 3. DRG 医保控费核算（按北京协和/北京市三甲分项账单核算）
    const totalCost = s.costTriageAndConsult + s.costService + s.costDrug + s.costConsumable;
    const bench = gt.drgBenchmarkCost;
    const drgDiff = bench - totalCost; // 正数=结余，负数=超支
    const unnecHit = (gt.unnecessaryExams || []).filter(id => orderedIds.has(id)||s.pending.some(e=>e.examId===id));
    let drgGrade = 'DRG 精准控费（结余奖励）';
    let drgClass = '';
    if (drgDiff < 0) {
      drgGrade = 'DRG 超支预警（扣减科室绩效）';
      drgClass = 'bad';
    } else if (unnecHit.length > 0) {
      drgGrade = '基本达标（含部分过度检查）';
      drgClass = 'warn';
    }

    const review=strict()?Assessment.score(c,s,chosenDiagName,diagEval,dispOk,drgDiff):null;
    if(review){
      review.consults=s.consults.map(x=>({dept:x.deptTitle,note:c.consultResponses?.[x.deptId]||'无补充意见'}));
      osceScore=review.total;
      diagCorrect=review.valid;
    }
    // 更新医院生涯统计
    recordVitals('结案');
    s.settled = true;
    const repDelta = diagCorrect && hitContras.length === 0 ? (osceScore >= 85 ? 8 : 4) : -10;
    state.career.reputation = Math.max(0, state.career.reputation + repDelta);
    state.career.drgBalance += drgDiff;
    if (!state.career.solvedIds.includes(c.id)) {
      state.career.solvedIds.push(c.id);
    }
    state.career.solvedCount += 1;
    try{saveCareer();}catch{showToast('生涯数据写入失败','warn');}
    renderCareerStats();
    renderDrg(true);
    renderReports();
    renderExamGrid();

    // 渲染结案成绩单弹窗
    const body = $('settlementBody');
    body.innerHTML = `
      <div class="score-hero">
        <div class="score-box">
          <div class="score-num ${osceScore < 60 ? 'bad' : osceScore < 80 ? 'warn' : ''}">${osceScore}</div>
          <div class="score-lbl">OSCE 临床综合评分 (${state.mode === 'osce' ? '硬核模式' : '学习模式'})</div>
        </div>
        <div class="score-box">
          <div class="score-num ${drgClass}">${drgDiff >= 0 ? '+¥' + drgDiff : '-¥' + Math.abs(drgDiff)}</div>
          <div class="score-lbl">DRG 病组盈余（实花 ¥${totalCost} / 标杆 ¥${bench}）</div>
        </div>
        <div class="score-box">
          <div class="score-num ${repDelta < 0 ? 'bad' : ''}">${repDelta >= 0 ? '+' + repDelta : repDelta}</div>
          <div class="score-lbl">医院临床声誉变动 · 模拟耗时 ${s.elapsedMin} 分钟</div>
        </div>
      </div>

      ${renderReview(s)}
      <div class="ai-eval-card" id="aiEvalCardBox">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:6px;">
          <strong>🤖 AI 混合诊断临床评判（${diagEval.engine === 'ai' ? '大模型主任医师' : '本地临床语义引擎'}）</strong>
          <span>
            有效性：<strong>${diagEval.isValid ? '✅ 有效' : '❌ 无效/误诊'}</strong>
            <span class="severity-badge sev-${diagEval.sevLevel}">危重度：${diagEval.severity}</span>
          </span>
        </div>
        <div style="font-size:12.5px;margin-bottom:4px;"><strong>你的诊断：</strong>${safeText(chosenDiagName)}</div>
        <div style="font-size:12.5px;margin-bottom:4px;">${safeText(diagEval.comment)}</div>
        ${diagEval.matchedBonus && diagEval.matchedBonus.length > 0 ? `<div class="text-success" style="font-size:12px;">✨ 识别到的并发症/合并症：${diagEval.matchedBonus.join('、')}</div>` : ''}
        ${diagEval.wrongMixed && diagEval.wrongMixed.length > 0 ? `<div class="text-danger" style="font-size:12px;">⚠ 多余/错误诊断项：${safeText(diagEval.wrongMixed.join("、"))}</div>` : ''}
        <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <button type="button" id="btnCopyJudgePrompt" class="btn btn-outline btn-xs">📋 复制给 DeepSeek 网页端主任医师深度评判（零成本）</button>
          <button type="button" id="btnToggleJudgePaste" class="btn btn-primary btn-xs">📥 贴回网页 AI 评判结果</button>
        </div>
        <div id="judgePasteWrap" class="hidden" style="margin-top:6px;">
          <textarea id="judgePasteInput" class="text-ctrl full-width" rows="3" placeholder="把 DeepSeek 网页端返回的评判 JSON 或评语粘贴到这里..."></textarea>
          <button type="button" id="btnApplyJudgePaste" class="btn btn-success btn-xs" style="margin-top:4px;">写入主考官评判</button>
        </div>
      </div>

      <div class="review-section">
        <h4>📋 OSCE 诊疗过程逐项评分</h4>
        <ul class="review-list">
          ${osceDetails.map(line => `<li>${safeText(line)}</li>`).join('')}
        </ul>
      </div>

      <div class="review-section">
        <h4>💰 DRG 医保政策结算（${safeText(gt.drgGroup)}）</h4>
        <p style="margin:4px 0;">结论：<strong>${drgGrade}</strong>（医事/会诊 ¥${s.costTriageAndConsult} + 检查/操作 ¥${s.costService} + 药品/对比剂 ¥${s.costDrug} + 医用耗材 ¥${s.costConsumable} = <strong>¥${totalCost}</strong>）</p>
        <p class="text-muted" style="margin:2px 0 4px;font-size:11.5px;">定价基准：${PRICING_POLICY.hospitalName} · ${PRICING_POLICY.note}</p>
        ${unnecHit.length > 0 ? `<p class="text-danger" style="margin:4px 0;">⚠ 医保飞检提示：存在非必要高价检查（${unnecHit.map(id => EXAMS.find(e => e.id === id)?.name).join('、')}），建议遵循阶梯检查原则。</p>` : '<p class="text-success" style="margin:4px 0;">✅ 未发现明显大撒网式无关高价检查，符合合理检查规范。</p>'}
      </div>

      <div class="review-section review-study">
        <h4>🎓 西综考研 / 执业医 / 临床指南复盘卡片</h4>
        <ul class="review-list">
          ${(gt.review?.keyPoints || []).map(k => `<li>${safeText(k)}</li>`).join('')}
        </ul>
        <p class="review-trap-box">
          <strong>🔥 高频易错陷阱：</strong>${safeText(gt.review?.examTrap || '')}
        </p>
      </div>
    `;

    if(review){
      $('aiEvalCardBox').remove();
      const section=body.querySelector('.review-list').parentElement;
      section.innerHTML='<h4>OSCE · 八维评分</h4>'+Assessment.summary(review,safeText)+'<button id="exportOne" class="btn btn-outline btn-sm">复制本次复盘文字</button><span id="saveNote"></span>';
      $('exportOne').onclick=async()=>{const ok=await copyToClipboard(Assessment.text([review]));showToast(ok?'已复制本次 OSCE 复盘':'复制失败',ok?'success':'warn');};
      try{Assessment.save(review);$('saveNote').textContent=' 已存入病例库 → 错题本';}
      catch{$('saveNote').textContent=' 保存失败，请先复制本次复盘文字';}
    }
    const shareScore=document.createElement('button');shareScore.className='btn btn-outline btn-sm';shareScore.textContent='复制成绩卡（不含答案）';
    shareScore.onclick=async()=>{const code=window.ClinSim.Invite.encode(c,state.sceneMode,state.mode);const text=['临床诊疗模拟器 · 学习成绩卡',code?'挑战码：'+code:'自定义病例','综合成绩：'+osceScore+'/100','模拟耗时：'+s.elapsedMin+' 分钟','DRG '+(drgDiff>=0?'结余':'超支')+'：¥'+Math.abs(drgDiff)].join('\n');const ok=await copyToClipboard(text);showToast(ok?'已复制成绩卡':'复制失败',ok?'success':'warn');};body.prepend(shareScore);
    openModal('modalSettlement');

    // 绑定结案弹窗内的 DeepSeek 网页端主任医师评判桥接按钮
    const btnCopyJudge = $('btnCopyJudgePrompt');
    if (btnCopyJudge) {
      btnCopyJudge.addEventListener('click', async () => {
        const prompt = AIEngine.buildJudgePrompt(c, chosenDiagName, sessionSummary);
        const ok = await copyToClipboard(prompt);
        showToast(ok ? '✅ 已复制主任医师评判提示词！请粘贴到 DeepSeek 网页端获取深度点评。' : '复制失败', ok ? 'success' : 'warn');
      });
    }
    const btnToggleJudge = $('btnToggleJudgePaste');
    if (btnToggleJudge) {
      btnToggleJudge.addEventListener('click', () => $('judgePasteWrap').classList.toggle('hidden'));
    }
    const btnApplyJudge = $('btnApplyJudgePaste');
    if (btnApplyJudge) {
      btnApplyJudge.addEventListener('click', () => {
        const raw = $('judgePasteInput').value.trim();
        if (!raw) return;
        const parsed = AIEngine.parseJudgeJson(raw, diagEval);
        const card = $('aiEvalCardBox');
        const note=document.createElement('p');note.textContent='AI 补充评语 · '+parsed.comment;card.append(note);
        showToast('✅ 已写入 DeepSeek 网页端主考官评判结果！', 'success');
      });
    }
  }

  // ==================== UI 渲染器 ====================
  function renderAll() {
    renderCareerStats();
    renderAiModeBadge();
    renderPatientHeader();
    renderMonitor();
    renderChat();
    renderQuickPrompts();
    renderSymptoms();
    renderExamGrid();
    renderReports();
    renderOrders();
    renderConsults();
    renderRescues();
    renderDDx();
    renderDrg(state.session.settled);
    renderTimeline();
    renderWardRoundBar();
    if (BedsideMonitor && state.session && state.currentCase) {
      const idx = state.cases.findIndex(x => x.id === state.currentCase.id) + 1;
      const sceneObj = CLINICAL_MODES.find(m => m.id === state.sceneMode);
      BedsideMonitor.sync(state.session, state.currentCase, `${deptName(state.currentCase.department)} · ${sceneObj ? sceneObj.name : ''}`, idx);
      if ($('monSceneTag')) $('monSceneTag').textContent = sceneObj ? `${sceneObj.icon} ${sceneObj.name}` : '监护中';
    }
  }

  function renderWardRoundBar() {
    const bar = $('wardRoundBar');
    if (!bar) return;
    if (state.sceneMode === 'inpatient') {
      bar.classList.remove('hidden');
      $('wardDayBadge').textContent = `🛏️ 住院第 ${state.session.hospitalDay} 天`;
    } else {
      bar.classList.add('hidden');
    }
  }

  function renderCareerStats() {
    $('statReputation').textContent = state.career.reputation;
    const bal = state.career.drgBalance;
    const balEl = $('statDrgBalance');
    balEl.textContent = bal >= 0 ? `+¥${bal}` : `-¥${Math.abs(bal)}`;
    balEl.className = `stat-val ${bal >= 0 ? 'positive' : 'negative'}`;
    $('statSolved').textContent = state.career.solvedCount;
  }

  function renderAiModeBadge() {
    const mode = state.aiConfig.mode;
    const dot = $('aiModeDot');
    const lbl = $('chatEngineLabel');
    const bridgeBar = $('webBridgeBar');
    const sendBtn = $('btnSendChat');
    if(strict()){bridgeBar.classList.add('hidden');lbl.textContent='本站 · 病例脚本';sendBtn.textContent='发送';return;}

    if (mode === 'api' && state.aiConfig.apiKey) {
      dot.className = 'dot dot-online';
      lbl.textContent = `API 直连 (${state.aiConfig.model})`;
      bridgeBar.classList.add('hidden');
      sendBtn.textContent = '提问';
    } else if (mode === 'web_bridge') {
      dot.className = 'dot dot-online';
      lbl.textContent = 'DeepSeek 网页端桥接 (零成本)';
      bridgeBar.classList.remove('hidden');
      sendBtn.textContent = '提问并复制';
    } else {
      dot.className = 'dot dot-offline';
      lbl.textContent = '离线模拟引擎';
      bridgeBar.classList.add('hidden');
      sendBtn.textContent = '提问';
    }
  }

  function renderPatientHeader() {
    const c = state.currentCase;
    const p = c.patient;
    const s = state.session;
    $('patientAvatar').textContent = p.name.slice(0, 1);
    $('patientName').textContent = p.name;
    $('patientGenderAge').textContent = `${p.gender} · ${p.age}岁`;
    $('patientDeptTag').textContent = deptName(c.department);
    $('patientDiffTag').textContent = c.difficulty;
    $('patientArrival').textContent = p.arrival;
    $('patientAllergy').innerHTML = s.allergyAsked
      ? `过敏史：<strong class="${p.allergy.includes('无') ? 'text-success' : 'text-danger'}">${safeText(p.allergy)}</strong>`
      : strict() ? '' : '过敏史：<span class="text-muted">尚未询问（问诊必查！）</span>';
  }

  function renderMonitor() {
    const s = state.session;
    const v = s.vitals;
    const box = $('monitorBox');
    const badge = $('patientStatusBadge');

    if ($('vConscious')) $('vConscious').textContent = v.gcs.replace(/\s*\(.*/, '');

    if (s.isCollapsed) {
      box.classList.add('critical');
      badge.className = 'status-badge status-danger';
      badge.textContent = '危急崩溃 · 抢救';
      $('codeBlueBanner').classList.remove('hidden');
      $('codeBlueReason').textContent = strict()?'生命体征突变':state.currentCase.deterioration.collapseReason;
      $('codeBlueTimer').textContent = `抢救已持续 ${s.elapsedMin - s.collapseAt} 分钟`;
    } else {
      box.classList.remove('critical');
      $('codeBlueBanner').classList.add('hidden');
      const isWarn = v.sbp < 100 || v.spo2 < 93 || v.hr > 115;
      badge.className = `status-badge ${isWarn ? 'status-warn' : 'status-stable'}`;
      badge.textContent = isWarn ? '高危预警' : '体征平稳';
    }
  }

  function renderChat() {
    const log = $('chatLog');
    log.innerHTML = state.session.chatHistory.map(m => {
      if (m.role === 'system') return `<div class="msg msg-system">${safeText(m.text)}</div>`;
      const isDoc = m.role === 'doctor';
      return `
        <div class="msg ${isDoc ? 'msg-doctor' : 'msg-patient'}">
          <div class="msg-role">${isDoc ? '主治医生（你）' : state.currentCase.patient.name}</div>
          <div>${safeText(m.text)}</div>
        </div>
      `;
    }).join('');
    log.scrollTop = log.scrollHeight;
  }

  function renderQuickPrompts() {
    const c = state.currentCase;
    const s = state.session;
    const wrap = $('quickPrompts');
    // 硬核模式不直接泄露具体隐藏话题标签，仅给通用问诊维度
    if (state.mode === 'osce') {
      wrap.replaceChildren();
      return;
    }
    wrap.innerHTML = c.interviewTopics.map(t => {
      const asked = s.askedTopics.has(t.id);
      return `<button type="button" class="quick-chip ${asked ? 'asked' : ''}" data-q="${safeText(t.label)}">${asked ? '✓ ' : ''}${safeText(t.label)}</button>`;
    }).join('');
  }

  function renderSymptoms() {
    const c = state.currentCase;
    const s = state.session;
    $('symptomProgress').textContent = strict() ? '病历记录' : `已发现 ${s.revealedSymptoms.size} / ${c.symptoms.length}`;
    $('symptomList').innerHTML = c.symptoms.map(sym => {
      const rev = s.revealedSymptoms.has(sym.id);
      const just = s.recentlyUnlocked.has(sym.id);
      if (!rev && strict()) return '';
      if (!rev) {
        return `<div class="symptom-chip hidden-sym" title="通过问诊、查体或辅助检查解锁">❓ 待发现（${safeText(sym.category)}）</div>`;
      }
      if(strict()) return sym.revealedBy==='initial' || sym.category==='过敏史' ? '<span class="symptom-chip revealed">'+safeText(sym.name.split('（典型')[0])+'</span>' : '';
      const cls = sym.isCritical ? 'critical' : 'revealed';
      return `<div class="symptom-chip ${cls} ${just ? 'just-unlocked' : ''}">${sym.isCritical ? '⚠ ' : '✓ '}[${safeText(sym.category)}] ${safeText(sym.name)}</div>`;
    }).join('') + '<div id="physicalNotes" style="display:contents"></div>';
    Station.renderSteps(s,strict(),safeText);
  }

  function formatItemBreakdown(sFee, dFee, cFee) {
    const parts = [];
    if (sFee > 0) parts.push(`服务¥${sFee}`);
    if (dFee > 0) parts.push(`药/剂¥${dFee}`);
    if (cFee > 0) parts.push(`耗材¥${cFee}`);
    return parts.length > 0 ? parts.join(' + ') : '已含在北京市医事服务费内';
  }

  function renderExamGrid() {
    const s = state.session;
    const cat = s.activeExamCat;
    const kw = (s.examSearch || '').trim().toLowerCase();
    const orderedIds = new Set(s.orderedExams.map(e => e.examId));

    // 渲染 6 大检查分类按钮并标出各项数量
    $('examCatBar').innerHTML = EXAM_CATEGORIES.filter(c=>!strict() || c.id!=='physical').map(c => {
      const cnt = EXAMS.filter(e => e.cat === c.id).length;
      const active = !kw && cat === c.id;
      return `<button type="button" class="subtab-btn ${active ? 'active' : ''}" data-exam-cat="${c.id}">${c.name} (${cnt})</button>`;
    }).join('');

    const list = kw
      ? EXAMS.filter(e => strict() ? e.cat !== 'physical' && e.name.toLowerCase().includes(kw) : e.name.toLowerCase().includes(kw) || e.desc.toLowerCase().includes(kw) || e.id.toLowerCase().includes(kw))
      : EXAMS.filter(e => e.cat === cat);

    if (list.length === 0) {
      $('examGrid').innerHTML = '<div class="empty-state">未找到匹配的检查项目，试试其他关键词（如：CT、心电图、血气、穿刺、超声）。</div>';
      return;
    }

    $('examGrid').innerHTML = list.map(exam => {
      const done = s.pending.some(e => e.examId === exam.id);
      return `
        <button type="button" class="action-card ${done ? 'done' : ''}" data-exam-id="${exam.id}" ${done || s.settled ? 'disabled' : ''}>
          <div class="action-card-top">
            <span>${done ? '送检中 · ' : orderedIds.has(exam.id) ? '复查 · ' : ''}${exam.name}</span>
            <span class="action-cost">${exam.cost === 0 ? '¥0' : '¥' + exam.cost}</span>
          </div>
          <div class="action-desc">${exam.desc} · 约${exam.timeMin}分钟</div>
          <div class="cost-detail-line">${formatItemBreakdown(exam.serviceCost, exam.drugCost, exam.consumableCost)}</div>
        </button>
      `;
    }).join('');
  }

  function renderReports() {
    const s = state.session;
    const list = s.orderedExams;
    const queue = [...s.pending].sort((a,b) => a.timeMin - b.timeMin);
    $('reportCountBadge').textContent = list.length + ' 份';
    $('clockLabel').textContent = 'T+' + s.elapsedMin + ' 分';
    $('btnNextWardDay').disabled = s.settled || s.isCollapsed;
    $('waitFive').disabled = s.settled || s.isCollapsed;
    $('waitNext').disabled = s.settled || s.isCollapsed || !queue.length;
    $('waitNext').textContent = queue.length ? '下一份 +' + (nextDue(s)-s.elapsedMin) + ' 分' : '下一份';
    $('btnSubmitCase').textContent = s.settled ? '查看结案报告' : '确认诊断并结案';
    const pending = queue.length ? '<div class="pending-line">' + (s.settled ? '结案时未回报' : '送检中') +
      queue.map(x => '<span>' + safeText(x.name) + ' · ' + (x.timeMin-s.elapsedMin) + ' 分</span>').join('') + '</div>' : '';
    if (!list.length) {
      $('reportsList').innerHTML = pending || '<div class="empty-state">可同时开多项检查。问诊和处置会推进时间，也可以直接等到下一份报告。</div>';
      return;
    }
    $('reportsList').innerHTML = pending + list.map(item => {
      const critical = item.result.table?.some(r => r.flag === 'CRIT');
      let bodyHtml = '';
      if (item.result.table) {
        bodyHtml = `
          <table class="lab-table">
            <thead><tr><th>检验项目</th><th>结果</th><th>单位</th><th>参考范围</th><th>提示</th></tr></thead>
            <tbody>
              ${item.result.table.map(r => `
                <tr>
                  <td>${safeText(r.name)}</td>
                  <td class="flag-${safeText(r.flag)}">${safeText(r.val)}</td>
                  <td>${safeText(r.unit)}</td>
                  <td>${safeText(r.ref)}</td>
                  <td class="flag-${safeText(r.flag)}">${r.flag === 'CRIT' ? '危急值 ‼' : r.flag === 'H' ? '偏高 ↑' : r.flag === 'L' ? '偏低 ↓' : '正常'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `;
      } else {
        bodyHtml = `<div>${safeText(item.result.summary)}</div>`;
      }
      return `
        <div class="report-card">
          <div class="report-head">
            <span>${critical ? "🔴 危急值 · " : ""}${safeText(item.name)}${item.repeat ? " · 复查 " + item.repeat : ""}</span>
            <span class="text-muted" style="font-size:11.5px;">${item.orderedAt} → ${item.timeMin} 分 · ¥${item.cost}</span>
          </div>
          <div class="report-body">${item.fixed ? "<small>沿用病例预设，未模拟动态变化</small>" : ""}${bodyHtml}</div>
        </div>
      `;
    }).join('');
  }

  function renderOrders() {
    const c = state.currentCase;
    const s = state.session;

    // 诊断选择器（学习模式显示固定下拉 + 自由混合输入框；硬核模式隐藏下拉，纯自由混合输入）
    const diagSel = $('finalDiagnosisSelect');
    const diagInp = $('customDiagnosisInput');
    diagInp.classList.remove('hidden');
    if (state.mode === 'learn') {
      diagSel.classList.remove('hidden');
      const prev = diagSel.value;
      diagSel.innerHTML = `<option value="">-- 可选：快捷填入固定主诊断（也可直接在下方手写混合诊断） --</option>` +
        c.differentialPool.map(d => `<option value="${safeText(d.id)}">${safeText(d.name)}</option>`).join('');
      if (c.differentialPool.some(d => d.id === prev)) diagSel.value = prev;
    } else {
      diagSel.classList.add('hidden');
    }

    // 已选医嘱快速一览条（跨分类勾选时不丢失视野）
    const selBar = $('selectedMedsBar');
    if (s.selectedMeds.size > 0) {
      selBar.classList.remove('hidden');
      selBar.innerHTML = `<span style="font-size:11.5px;font-weight:700;color:var(--primary);">已选医嘱 (${s.selectedMeds.size})：</span>` +
        Array.from(s.selectedMeds).map(id => {
          const m = MEDICATIONS.find(x => x.id === id);
          return m ? `<span class="selected-med-pill" data-med-id="${m.id}" title="点击取消勾选">${m.name} ×</span>` : '';
        }).join('');
    } else {
      selBar.classList.add('hidden');
      selBar.innerHTML = '';
    }

    // 药房分类栏 + 搜索过滤
    const mKw = (s.medSearch || '').trim().toLowerCase();
    $('medCatBar').innerHTML = MED_CATEGORIES.map(cat => {
      const cnt = MEDICATIONS.filter(m => m.cat === cat.id).length;
      const active = !mKw && s.activeMedCat === cat.id;
      return `<button type="button" class="subtab-btn ${active ? 'active' : ''}" data-med-cat="${cat.id}">${cat.name} (${cnt})</button>`;
    }).join('');

    const medList = mKw
      ? MEDICATIONS.filter(m => strict()?m.name.toLowerCase().includes(mKw):m.name.toLowerCase().includes(mKw) || m.desc.toLowerCase().includes(mKw) || m.id.toLowerCase().includes(mKw))
      : MEDICATIONS.filter(m => m.cat === s.activeMedCat);

    // 药物勾选列表（含药费与耗材拆分）
    $('medGrid').innerHTML = medList.length === 0
      ? '<div class="empty-state">未找到匹配药物，请更换关键词检索。</div>'
      : medList.map(m => {
        const sel = s.selectedMeds.has(m.id);
        return `
          <div class="med-item ${sel ? 'selected' : ''}" data-med-id="${m.id}">
            <div class="med-item-top">
              <span>${sel ? '☑ ' : '☐ '}${m.name}</span>
              <span class="action-cost">¥${m.cost}</span>
            </div>
            <div class="med-cat">${m.desc}</div>
            <div class="cost-detail-line">${formatItemBreakdown(0, m.drugCost, m.consumableCost)}</div>
          </div>
        `;
      }).join('');

    // 学习模式下对已知过敏史给轻度警示（禁忌考核留到结案但提示注意过敏）
    const warnBox = $('medWarningBox');
    if (state.mode === 'learn' && s.allergyAsked && c.patient.allergy.includes('青霉素') && s.selectedMeds.has('med_penicillin')) {
      warnBox.classList.remove('hidden');
      warnBox.textContent = '⚠ HIS 合理用药拦截提醒：病历已记录患者【青霉素过敏】，严禁开具青霉素类药物！';
    } else {
      warnBox.classList.add('hidden');
    }
  }

  function renderConsults() {
    const s = state.session;
    const consultDepts = DEPARTMENTS.filter(d => d.id !== 'all' && d.id !== 'er');
    $('consultDeptGrid').innerHTML = consultDepts.map(d => {
      const done = s.consults.some(x => x.deptId === d.id);
      return `
        <button type="button" class="action-card ${done ? 'done' : ''}" data-consult-dept="${d.id}">
          <div class="action-card-top">
            <span>${done ? '✓ ' : '📞 '}${d.name}</span>
            <span class="action-cost">¥50</span>
          </div>
          <div class="action-desc">请专科主治急会诊</div>
        </button>
      `;
    }).join('');

    $('consultLog').innerHTML = s.consults.length === 0
      ? '<div class="empty-state">暂无会诊记录。</div>'
      : s.consults.map(item => `
        <div class="consult-entry">
          <div style="font-weight:700;margin-bottom:3px;">${item.deptTitle} · 第 ${item.timeMin} 分钟回复</div>
          <div>${item.text}</div>
        </div>
      `).join('');
  }

  function renderRescues() {
    const s = state.session;
    const rKw = (s.rescueSearch || '').trim().toLowerCase();

    $('rescueCatBar').innerHTML = RESCUE_CATEGORIES.map(cat => {
      const cnt = RESCUE_ACTIONS.filter(r => r.cat === cat.id).length;
      const active = !rKw && s.activeRescueCat === cat.id;
      return `<button type="button" class="subtab-btn ${active ? 'active' : ''}" data-rescue-cat="${cat.id}">${cat.name} (${cnt})</button>`;
    }).join('');

    const rList = rKw
      ? RESCUE_ACTIONS.filter(r => strict()?r.name.toLowerCase().includes(rKw):r.name.toLowerCase().includes(rKw) || r.desc.toLowerCase().includes(rKw) || r.id.toLowerCase().includes(rKw))
      : RESCUE_ACTIONS.filter(r => r.cat === s.activeRescueCat);

    $('rescueGrid').innerHTML = rList.length === 0
      ? '<div class="empty-state">未找到匹配抢救处置，请更换关键词检索。</div>'
      : rList.map(r => `
        <button type="button" class="action-card" data-rescue-id="${r.id}">
          <div class="action-card-top">
            <span>🚨 ${safeText(r.name)}</span>
            <span class="action-cost">¥${r.cost}</span>
          </div>
          <div class="action-desc">${r.desc}</div>
          <div class="cost-detail-line">${formatItemBreakdown(r.serviceCost, r.drugCost, r.consumableCost)}</div>
        </button>
      `).join('');

    $('rescueLog').innerHTML = s.rescues.length === 0
      ? ''
      : s.rescues.map(r => `<div class="rescue-entry">第 ${r.timeMin} 分钟：已执行 <strong>${safeText(r.name)}</strong></div>`).join('');
  }

  // 《医院计划》核心：动态鉴别诊断池
  function renderDDx() {
    const container = $('ddxContainer');
    const hint = $('ddxModeHint');
    if (state.mode === 'osce') {
      hint.textContent = 'OSCE 已锁定';
      container.innerHTML = `
        <div class="osce-mask">
          <div style="font-size:24px;margin-bottom:6px;">🔒</div>
          <strong>硬核 · OSCE 考核模式</strong><br/>
          鉴别诊断提示池已隐藏。<br/>
          请结合自由问诊、真实化验单与影像描述独立完成临床推理！
        </div>
      `;
      return;
    }

    hint.textContent = '动态收敛中';
    const c = state.currentCase;
    const rev = state.session.revealedSymptoms;

    const scored = c.differentialPool.map(dx => {
      const ruledOut = (dx.excluding || []).some(ex => rev.has(ex));
      const matched = dx.expected.filter(id => rev.has(id));
      const pct = ruledOut ? 0 : Math.round((matched.length / Math.max(1, dx.expected.length)) * 100);
      return { dx, ruledOut, matched, pct };
    }).sort((a, b) => Number(a.ruledOut) - Number(b.ruledOut) || b.pct - a.pct);

    container.innerHTML = scored.map(({ dx, ruledOut, matched, pct }) => `
      <div class="ddx-item ${ruledOut ? 'ruled-out' : ''}">
        <div class="ddx-top">
          <span class="ddx-name">${safeText(dx.name)}</span>
          <span class="ddx-pct">${ruledOut ? '已排除' : pct + '% 匹配'}</span>
        </div>
        <div class="ddx-bar"><div class="ddx-bar-fill" style="width:${pct}%"></div></div>
        <div class="ddx-tags">
          ${dx.expected.map(sid => {
            const sym = c.symptoms.find(x => x.id === sid);
            const hit = rev.has(sid);
            return `<span class="ddx-sym-tag ${hit ? 'matched' : ''}">${hit ? '✓ ' + safeText(sym?.name.slice(0, 12) || sid) : '?'}</span>`;
          }).join('')}
        </div>
      </div>
    `).join('');
  }

  function renderDrg(showBenchmark = false) {
    const s = state.session;
    const gt = state.currentCase.groundTruth;
    const total = s.costTriageAndConsult + s.costService + s.costDrug + s.costConsumable;
    const bench = gt.drgBenchmarkCost;

    $('drgCurrentCost').textContent = `¥${total}`;
    $('drgBenchmarkText').textContent = showBenchmark || state.mode === 'learn' ? `¥${bench} (${gt.drgGroup.split('·')[0].trim()})` : '结案后揭晓';

    const ratio = Math.min(100, Math.round((total / bench) * 100));
    const bar = $('drgProgressBar');
    bar.style.width = `${ratio}%`;
    bar.className = `progress-fill ${total > bench ? 'over' : ratio > 80 ? 'warn' : ''}`;

    $('drgStatusNote').textContent = total > bench
      ? `⚠ 已超出该病组 DRG 标杆费用 ¥${total - bench}，结案将扣减绩效！`
      : ratio > 80
        ? '提示：接近 DRG 费用红线，请聚焦最关键的确诊检查与核心用药。'
        : '费用健康（协和/北京三甲药耗零加成口径）：精准开单可获 DRG 结余奖励。';

    if(strict()&&!showBenchmark){bar.style.width='0%';$('drgStatusNote').textContent='结案后显示费用偏差';}
    $('costBreakdown').innerHTML = `
      <span>医事/会诊 ¥${s.costTriageAndConsult}</span>
      <span>检查/操作 ¥${s.costService}</span>
      <span>药品/对比剂 ¥${s.costDrug}</span>
      <span>医用耗材 ¥${s.costConsumable}</span>
    `;
  }

  function renderTimeline() {
    const s = state.session;
    $('turnCounter').textContent = `已耗时 ${s.elapsedMin} 分钟`;
    $('timelineLog').innerHTML = s.timeline.map(t => `
      <div class="tl-item">
        <span class="tl-time">[${String(t.min).padStart(2, '0')}m]</span>
        <span>${safeText(t.text)}</span>
      </div>
    `).join('');
  }

  // ==================== 导航与下拉初始化 ====================
  function populateSelectors() {
    $('deptFilter').innerHTML = DEPARTMENTS.map(d => `<option value="${d.id}">${d.name}</option>`).join('');
    $('dispositionSelect').innerHTML = DISPOSITIONS.map(d => `<option value="${d.id}">${d.name}</option>`).join('');
    $('transferDeptSelect').innerHTML = DEPARTMENTS.filter(d => d.id !== 'all')
      .map(d => `<option value="${d.id}">转入：${d.name}</option>`).join('');
    refreshCaseSelect();
  }

  function refreshCaseSelect() {
    const filtered = state.deptFilter === 'all'
      ? state.cases
      : state.deptFilter === 'special'
        ? state.cases.filter(c => c.isSpecial)
        : state.cases.filter(c => c.department === state.deptFilter || c.groundTruth.idealDepartment === state.deptFilter);

    $('caseSelect').innerHTML = filtered.map(c =>
      strict() ? `<option value="${state.cases.indexOf(c)}">考站 ${state.cases.indexOf(c)+1}</option>` : `<option value="${c.id}">[${deptName(c.department)}] ${safeText(c.title)}</option>`
    ).join('');

    if (filtered.length > 0 && (!state.currentCase || !filtered.some(x => x.id === state.currentCase.id))) {
      startCase(filtered[0].id);
    } else if (state.currentCase) {
      $('caseSelect').value = strict()?String(state.cases.indexOf(state.currentCase)):state.currentCase.id;
    }
  }

  function switchTab(tabName) {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tabName));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.toggle('active', c.id === `tab-${tabName}`));
  }

  function openModal(id) { $(id).classList.remove('hidden'); }
  function closeModal(id) { $(id).classList.add('hidden'); }

  function renderCaseLibraryModal() {
    const attrs=c=>{const v=Station.config(c);return [c.difficulty,v.tracks,v.system,v.trap]};
    const filters=['难度','考试','系统','陷阱'];
    if(!$('studyFilters').children.length){
      $('studyFilters').innerHTML=filters.map((title,i)=>'<select class="select-ctrl"><option value="">'+title+'</option>'+Array.from(new Set(state.cases.flatMap(c=>String(attrs(c)[i]).split(' '))),t=>'<option>'+safeText(t)+'</option>').join('')+'</select>').join('');
      $('studyFilters').onchange=renderCaseLibraryModal;
    }
    const choices=Array.from($('studyFilters').children,x=>x.value);
    $('caseLibraryList').innerHTML = state.cases.filter(c=>choices.every((x,i)=>!x||String(attrs(c)[i]).split(' ').includes(x))).map(c => {
      const spec=Station.config(c);
      const done = state.career.solvedIds.includes(c.id);
      return `
        <div class="case-lib-item">
          <div>
            <strong>${done ? '✅ ' : ''}${safeText(c.title)}</strong>
            <div class="text-muted" style="font-size:12px;">
              ${deptName(c.department)} · ${safeText(attrs(c).join(" · "))} · 推荐 ${Station.duration(spec.goalSec)} / 上限 ${Station.duration(spec.limitSec)}
            </div>
          </div>
          <button type="button" class="btn btn-primary btn-xs" data-load-case="${c.id}">接诊此例</button>
        </div>
      `;
    }).join('');
  }

  // ==================== 事件绑定 ====================
  function updateTimer(){
    const s=state.session;
    if(!strict()||!s||s.settled)return;
    if(Station.tick(state.currentCase,s,showToast)){
      addTimeline('OSCE 硬时限已到');
      renderTimeline();
    }
  }
  function bindEvents() {
    $('groupStart').onclick=()=>{if(!strict())window.ClinSim.Group.start(state.currentCase)};
    setInterval(updateTimer,500);
    document.addEventListener('visibilitychange',updateTimer);
    $('stepPanel').ontoggle=()=>{ state.session.showSteps=$('stepPanel').open; };
    $('stepList').onclick=e=>{
      const s=state.session;
      if(s.settled||s.grading||s.isCollapsed) return;
      const finding=Station.examine(state.currentCase,s,e.target.dataset.step);
      if(!finding) return;
      s.showSteps=true;
      addTimeline(finding.label+' · '+finding.value);
      advanceClock(1);
      renderAll();
    };
    $('waitFive').onclick = () => waitForReport(5);
    $('waitNext').onclick = () => waitForReport();
    $('btnThemeToggle').addEventListener('click', () => {
      const next = state.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      showToast(next === 'dark' ? '🌙 已切换至暗色主题（夜间值班/护眼模式）' : '☀️ 已切换至亮色主题（日间HIS模式）', 'info');
    });

    $('deptFilter').addEventListener('change', e => {
      state.deptFilter = e.target.value;
      refreshCaseSelect();
    });

    $('caseSelect').addEventListener('change', e => startCase(strict()?state.cases[Number(e.target.value)].id:e.target.value));
    $('btnResetCase').addEventListener('click', () => startCase(state.currentCase.id));

    // 执业场景模式切换（门诊 / 急诊 / 住院医）
    document.querySelectorAll('.scene-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.sceneMode = btn.dataset.scene;
        document.querySelectorAll('.scene-btn').forEach(b => b.classList.toggle('active', b.dataset.scene === state.sceneMode));
        const sc = CLINICAL_MODES.find(m => m.id === state.sceneMode);
        showToast(`已切换至【${sc.icon} ${sc.name}】：${sc.desc}`, 'info');
        startCase(state.currentCase.id);
      });
    });

    $('btnNextWardDay').addEventListener('click', advanceWardDay);

    // 难度模式切换（学习 / OSCE）
    document.querySelectorAll('.diff-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if(btn.dataset.mode===state.mode)return;
        if(strict()&&!state.session.settled&&!confirm('退出考站将作废本次成绩并重置病例，确认退出？'))return;
        state.mode = btn.dataset.mode;
        state.deptFilter='all';$('deptFilter').value='all';
        refreshCaseSelect();startCase(state.currentCase.id);
        document.querySelectorAll('.diff-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === state.mode));
        showToast(state.mode === 'osce' ? '已切换至【硬核·OSCE 考核模式】，鉴别诊断池已隐藏！' : '已切换至【学习·游戏模式】，开启《医院计划》式鉴别诊断池。', 'info');
        renderAll();
      });
    });

    // 问诊表单 & 快捷问诊
    $('chatForm').addEventListener('submit', e => {
      e.preventDefault();
      handleDoctorQuestion($('chatInput').value);
    });

    $('quickPrompts').addEventListener('click', e => {
      const chip = e.target.closest('.quick-chip');
      if (chip) handleDoctorQuestion(chip.dataset.q);
    });

    // DeepSeek 网页端桥接事件
    $('btnCopySystemPrompt').addEventListener('click', async () => {
      if(strict()) return;
      const prompt = AIEngine.buildSystemPrompt(state.currentCase, true);
      const ok = await copyToClipboard(prompt);
      showToast(ok ? '✅ 已复制当前病例扮演提示词！请粘贴到 DeepSeek 网页端开启新对话。' : '复制失败，请检查浏览器剪贴板权限。', ok ? 'success' : 'warn');
    });

    $('btnTogglePasteReply').addEventListener('click', () => {
      $('webBridgePasteBox').classList.toggle('hidden');
      if (!$('webBridgePasteBox').classList.contains('hidden')) {
        $('webBridgeReplyInput').focus();
      }
    });

    $('btnSubmitBridgeReply').addEventListener('click', handleWebBridgeReply);

    // 独立常驻检查报告面板展开/还原
    $('btnToggleReportsExpand').addEventListener('click', () => {
      $('dockedReportsPanel').classList.toggle('expanded');
    });

    // Tab 切换 & 子 Tab
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // 检查分类切换（动态委托）与实时搜索
    $('examCatBar').addEventListener('click', e => {
      const btn = e.target.closest('.subtab-btn');
      if (!btn) return;
      state.session.activeExamCat = btn.dataset.examCat;
      state.session.examSearch = '';
      $('examSearchInput').value = '';
      renderExamGrid();
    });

    $('examSearchInput').addEventListener('input', e => {
      state.session.examSearch = e.target.value;
      renderExamGrid();
    });

    // 药房分类切换、搜索与已选医嘱条点击取消
    $('medCatBar').addEventListener('click', e => {
      const btn = e.target.closest('.subtab-btn');
      if (!btn) return;
      state.session.activeMedCat = btn.dataset.medCat;
      state.session.medSearch = '';
      $('medSearchInput').value = '';
      renderOrders();
    });

    $('medSearchInput').addEventListener('input', e => {
      state.session.medSearch = e.target.value;
      renderOrders();
    });

    $('selectedMedsBar').addEventListener('click', e => {
      const pill = e.target.closest('[data-med-id]');
      if (pill) toggleMedication(pill.dataset.medId);
    });

    // 抢救分类切换与搜索
    $('rescueCatBar').addEventListener('click', e => {
      const btn = e.target.closest('.subtab-btn');
      if (!btn) return;
      state.session.activeRescueCat = btn.dataset.rescueCat;
      state.session.rescueSearch = '';
      $('rescueSearchInput').value = '';
      renderRescues();
    });

    $('rescueSearchInput').addEventListener('input', e => {
      state.session.rescueSearch = e.target.value;
      renderRescues();
    });

    // 检查、药物、会诊、抢救点击委托
    $('examGrid').addEventListener('click', e => {
      const card = e.target.closest('[data-exam-id]');
      if (card) orderExam(card.dataset.examId);
    });

    $('medGrid').addEventListener('click', e => {
      const item = e.target.closest('[data-med-id]');
      if (item) toggleMedication(item.dataset.medId);
    });

    $('consultDeptGrid').addEventListener('click', e => {
      const card = e.target.closest('[data-consult-dept]');
      if (card) requestConsult(card.dataset.consultDept);
    });

    $('rescueGrid').addEventListener('click', e => {
      const card = e.target.closest('[data-rescue-id]');
      if (card) executeRescue(card.dataset.rescueId);
    });

    $('btnOpenRescue').addEventListener('click', () => switchTab('rescue'));

    $('dispositionSelect').addEventListener('change', e => {
      const disp = DISPOSITIONS.find(d => d.id === e.target.value);
      $('transferDeptSelect').classList.toggle('hidden', !disp?.needsDept);
    });

    $('btnSubmitCase').addEventListener('click', submitCase);

    // 选中固定主诊断时，自动带入下方混合诊断框方便继续追加并发症/合并症
    $('finalDiagnosisSelect').addEventListener('change', e => {
      const selId = e.target.value;
      if (!selId) return;
      const found = state.currentCase.differentialPool.find(d => d.id === selId);
      if (found) {
        const cur = $('customDiagnosisInput').value.trim();
        if (!cur) {
          $('customDiagnosisInput').value = found.name;
        } else if (!cur.includes(found.name)) {
          $('customDiagnosisInput').value = `${found.name}、${cur}`;
        }
      }
    });

    // AI 设置弹窗
    const syncApiFieldsVis = () => {
      const isApi = $('cfgAiMode').value === 'api';
      $('apiFieldsWrap').classList.toggle('hidden', !isApi);
    };

    $('btnAiSettings').addEventListener('click', () => {
      const cfg = state.aiConfig;
      $('cfgAiMode').value = cfg.mode;
      $('cfgApiPreset').value = cfg.preset;
      $('cfgBaseUrl').value = cfg.baseUrl;
      $('cfgModel').value = cfg.model;
      $('cfgApiKey').value = cfg.apiKey;
      $('cfgRememberKey').checked=!!cfg.rememberKey;
      syncApiFieldsVis();
      openModal('modalAiSettings');
    });

    $('cfgAiMode').addEventListener('change', syncApiFieldsVis);

    $('cfgApiPreset').addEventListener('change', e => {
      const p = AIEngine.PRESETS[e.target.value];
      if (p && p.baseUrl) {
        $('cfgBaseUrl').value = p.baseUrl;
        $('cfgModel').value = p.model;
      }
    });

    $('btnSaveAiCfg').addEventListener('click', () => {
      state.aiConfig = {
        mode: $('cfgAiMode').value,
        preset: $('cfgApiPreset').value,
        baseUrl: $('cfgBaseUrl').value.trim(),
        model: $('cfgModel').value.trim(),
        apiKey: $('cfgAiMode').value==='api'?$('cfgApiKey').value.trim():'',
        rememberKey: $('cfgAiMode').value==='api'&&$('cfgRememberKey').checked
      };
      AIEngine.saveConfig(state.aiConfig);
      renderAiModeBadge();
      closeModal('modalAiSettings');
      showToast('AI 驱动设置已保存！', 'success');
    });

    $('btnClearAiCfg').addEventListener('click', () => {
      $('cfgApiKey').value = '';
      $('cfgAiMode').value = 'offline';
      $('cfgRememberKey').checked=false;
      syncApiFieldsVis();
    });

    // Same-case challenge links/codes share only a built-in case ID, mode and scene.
    const invite=window.ClinSim.Invite;
    $('btnInvite').onclick=()=>{
      const code=invite.encode(state.currentCase,state.sceneMode,state.mode);
      $('inviteCode').textContent=code||'自定义病例请通过病例文字分享';
      $('inviteCopy').disabled=!code;
      $('inviteInfo').textContent=code?(/^https?:$/.test(location.protocol)?'复制包含网页链接的邀请。':'当前为本地网页，邀请仅包含挑战码；同学需使用相同版本。'):'自定义病例请先复制病例文字，接收者导入后自行练习。';
      $('inviteStatus').textContent='';openModal('modalInvite');
    };
    $('inviteCopy').onclick=async()=>{
      const code=invite.encode(state.currentCase,state.sceneMode,state.mode);
      if(!code)return;
      const ok=await copyToClipboard(invite.shareText(code,location));
      $('inviteStatus').textContent=ok?'邀请已复制，可发给同学。':'复制失败，请直接复制上方挑战码。';
    };
    $('inviteStart').onclick=()=>{
      const raw=$('inviteJoin').value.trim(),match=raw.match(/CS1-[0-9A-Z]{2}-[OEI][LS]/i);
      const target=invite.decode(match?.[0]||raw);
      if(!target){$('inviteStatus').textContent='挑战码无效，请核对版本与完整字符。';return;}
      if(state.session&&!state.session.settled&&!confirm('加入挑战会结束当前未完成接诊，继续？'))return;
      closeModal('modalInvite');startChallenge(target);
    };
    // 病例库与导入导出弹窗
    $('btnCaseManager').addEventListener('click', () => {
      if(strict()) return;
      renderCaseLibraryModal();
      $('cwMode').textContent=state.aiConfig.mode==='api'&&state.aiConfig.apiKey?'API 智能整理':'本地 / 网页 AI';
      try{Assessment.book(safeText)}catch{$('reviewList').textContent='无法读取错题本'}
      openModal('modalCaseManager');
    });

    const CaseText=window.ClinSim.CaseText;
    let checkedText='',checkedCase=null,busy=false;
    const resetCheck=()=>{
      checkedText='';checkedCase=null;$('cwReviewed').checked=false;
      $('btnConfirmImport').disabled=true;$('cwValidation').textContent='文字已修改，请重新检查。';
    };
    function checkCase(){
      resetCheck();const text=$('cwPreview').value,result=CaseText.compile(text);
      $('cwValidation').replaceChildren();
      const title=document.createElement('strong');
      title.textContent=result.errors.length?'还需核对 '+result.errors.length+' 项':'可导入 · '+result.case.title;
      $('cwValidation').append(title);
      for(const item of [...result.errors,...result.warnings]){const p=document.createElement('div');p.textContent=item;$('cwValidation').append(p);}
      if(!result.errors.length){checkedText=text;checkedCase=result.case;}
    }
    function preview(text){$('cwPreviewBox').classList.remove('hidden');$('cwPreview').value=text;checkCase();}
    $('btnExportCurrentCase').onclick=async()=>{
      if(strict()||!state.currentCase)return;
      const ok=await copyToClipboard(CaseText.describe(state.currentCase));
      showToast(ok?'已复制病例文字，可直接粘贴给 AI 或导入工具':'复制失败',ok?'success':'warn');
    };
    $('btnImportCaseToggle').onclick=()=>{$('importCaseBox').classList.toggle('hidden');};
    $('cwPreview').oninput=resetCheck;
    $('cwCheck').onclick=checkCase;
    $('cwReviewed').onchange=()=>{$('btnConfirmImport').disabled=!(checkedCase&&$('cwReviewed').checked&&checkedText===$('cwPreview').value);};
    $('cwTemplate').onclick=()=>{
      if(strict())return;
      preview(CaseText.describe(state.currentCase));
      $('importMsg').textContent='这是当前病例的可编辑文字模板。新建病例请修改所有相关资料，避免误用原病例答案。';
    };
    $('cwCopyPrompt').onclick=async()=>{
      if(strict())return;
      const text=$('importCaseTextarea').value.trim();
      if(!text){$('importMsg').textContent='请先输入病例资料或生成要求。';return;}
      const ok=await copyToClipboard(CaseText.prompt(text,$('cwTask').value==='generate'));
      $('importMsg').textContent=ok?'提示词已复制。粘贴到网页 AI，完成后将整段回复粘贴回输入框，选择整理已有病例，再点击识别并预览。':'复制失败，请重试。';
    };
    $('cwParse').onclick=async()=>{
      if(strict()||busy)return;
      const text=$('importCaseTextarea').value.trim();
      if(!text){$('importMsg').textContent='请先粘贴病例资料。';return;}
      const generate=$('cwTask').value==='generate';
      if(!generate&&CaseText.compile(text).errors.length===0){preview(text);$('importMsg').textContent='已识别文字病例。';return;}
      if(state.aiConfig.mode==='api'&&state.aiConfig.apiKey){
        if(!confirm('将输入内容发送到已配置的 AI 服务。请确保没有可识别真实患者身份的信息。继续？'))return;
        busy=true;$('cwParse').disabled=true;$('importMsg').textContent='AI 正在整理，请稍候……';
        try{const result=await CaseText.request(text,generate,state.aiConfig);preview(result);$('importMsg').textContent='AI 已返回病例草稿，请逐项核实，尤其是检查、诊断和医嘱。';}
        catch(err){$('importMsg').textContent=err.message+'；也可以使用网页 AI 整理。';}
        finally{busy=false;$('cwParse').disabled=false;}
      }else if(generate){$('importMsg').textContent='当前未启用 API。请点击复制给网页 AI 整理，粘贴回复并切换到整理已有病例。';}
      else{preview(text);$('importMsg').textContent='本地字段检查完成。普通病历若缺少结构，请复制给网页 AI 整理。';}
    };
    $('btnConfirmImport').onclick=()=>{
      if(strict()||!checkedCase||!$('cwReviewed').checked||checkedText!==$('cwPreview').value)return;
      try{
        const obj={...checkedCase,id:'custom_'+Date.now()+'_'+Math.random().toString(36).slice(2,8)};
        saveCustomCase(obj);state.deptFilter='all';$('deptFilter').value='all';
        $('studyFilters').replaceChildren();refreshCaseSelect();renderCaseLibraryModal();
        $('importCaseTextarea').value='';$('cwPreview').value='';resetCheck();$('cwPreviewBox').classList.add('hidden');
        $('importMsg').textContent='已入库：'+obj.title+'。可在下方列表接诊，不影响正在进行的病例。';
        showToast('病例已保存到原有病例库','success');
      }catch(err){$('importMsg').textContent='保存失败：'+err.message;}
    };

    $('caseLibraryList').addEventListener('click', e => {
      const btn = e.target.closest('[data-load-case]');
      if (btn) {
        startCase(btn.dataset.loadCase);
        $('caseSelect').value = btn.dataset.loadCase;
        closeModal('modalCaseManager');
      }
    });

    // 结案弹窗按钮
    $('btnReplayCase').addEventListener('click', () => {
      closeModal('modalSettlement');
      startCase(state.currentCase.id);
    });

    $('btnNextCase').addEventListener('click', () => {
      closeModal('modalSettlement');
      const idx = state.cases.findIndex(c => c.id === state.currentCase.id);
      const next = state.cases[(idx + 1) % state.cases.length];
      state.deptFilter = 'all';
      $('deptFilter').value = 'all';
      refreshCaseSelect();
      startCase(next.id);
      $('caseSelect').value = strict()?String(state.cases.indexOf(next)):next.id;
    });

    // 通用关闭弹窗
    document.querySelectorAll('[data-close-modal]').forEach(el => {
      el.addEventListener('click', () => closeModal(el.dataset.closeModal));
    });
  }

  function startChallenge(target){
    state.mode=target.mode;state.sceneMode=target.scene;state.deptFilter='all';$('deptFilter').value='all';
    document.querySelectorAll('.diff-btn').forEach(b=>b.classList.toggle('active',b.dataset.mode===state.mode));
    document.querySelectorAll('.scene-btn').forEach(b=>b.classList.toggle('active',b.dataset.scene===state.sceneMode));
    refreshCaseSelect();startCase(target.caseId);
  }

  // ==================== 启动 ====================
  function init() {
    applyTheme(state.theme);
    state.cases = loadAllCases();
    populateSelectors();
    if (BedsideMonitor) BedsideMonitor.init();
    bindEvents();
    const challenge=window.ClinSim.Invite.fromLocation(location);
    if(challenge)startChallenge(challenge);else startCase(state.cases[0].id);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
