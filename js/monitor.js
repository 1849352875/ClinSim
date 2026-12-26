window.ClinSim = window.ClinSim || {};

// ==================== 仿医院多参数床旁心电监护仪（60fps 动态生理波动 + 窦律/室早/室颤示波引擎） ====================
(function () {
  let canvas = null;
  let ctx = null;
  let rafId = null;
  let audioCtx = null;

  const state = {
    // 病例/急救驱动的“基准”生命体征
    baseVitals: { hr: 75, sbp: 120, dbp: 80, spo2: 98, rr: 18, temp: 36.8, gcs: '清醒 (15)' },
    // 监护仪当前实时波动后的“显示”生命体征
    liveVitals: { hr: 75, sbp: 120, dbp: 80, spo2: 98, rr: 18, temp: 36.8 },
    rhythmLabel: '窦性心律',
    pvcCount: 0,
    isCurrentBeatPvc: false,

    caseId: '',
    deptName: '急诊科',
    bedNo: 1,
    isCollapsed: false,
    frozen: false,
    silenced: false,
    beepEnabled: false,
    sweepX: 0,
    simTime: 0,
    lastFrameTs: 0,
    lastBeatIdx: -1,
    nibpLastTime: '00:00',
    nibpMeasuring: false,
    autoNibpCountdown: 25
  };

  function getEl(id) { return document.getElementById(id); }

  function playQrsBeep(spo2) {
    if (!state.beepEnabled || state.silenced) return;
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const clampedSp = Math.max(70, Math.min(100, spo2 || 98));
      const freq = 380 + (clampedSp - 70) * 14;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.085);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.09);
    } catch (_) {}
  }

  // 每秒生理微波动演算（呼吸性窦性心律不齐 RSA + 病情波动 + 定期袖带复测血压）
  function tickPhysiology() {
    const b = state.baseVitals;
    const lv = state.liveVitals;

    if (b.hr <= 0 || (state.isCollapsed && state.caseId === 'case_stemi_inf')) {
      lv.hr = 0;
      lv.sbp = b.sbp;
      lv.dbp = b.dbp;
      lv.spo2 = Math.max(60, b.spo2 + Math.round((Math.random() - 0.5) * 2));
      lv.rr = Math.max(0, b.rr + Math.round((Math.random() - 0.5) * 2));
      lv.temp = b.temp;
      state.rhythmLabel = '室颤 / VFib ‼';
      updateReadouts();
      return;
    }

    // 呼吸周期调制（吸气心率微快、呼气微慢：经典呼吸性窦性心律不齐 RSA）
    const respPhase = Math.sin(2 * Math.PI * (Math.max(8, b.rr) / 60) * state.simTime);
    const stressAmp = (b.hr > 110 || b.sbp < 95 || state.isCollapsed) ? 3.5 : 1.8;
    const hrJitter = Math.round(respPhase * stressAmp + (Math.random() - 0.5) * 2.2);
    lv.hr = Math.max(35, Math.min(185, b.hr + hrJitter));

    // 呼吸频率随病情/情绪微波动
    const rrJitter = Math.random() < 0.45 ? Math.round((Math.random() - 0.5) * 2) : 0;
    lv.rr = Math.max(6, Math.min(44, b.rr + rrJitter));

    // 血氧微幅波动（±1%）
    const spo2Jitter = Math.random() < 0.35 ? (Math.random() < 0.5 ? -1 : 1) : 0;
    lv.spo2 = Math.max(65, Math.min(100, b.spo2 + spo2Jitter));

    // 体温极微幅漂移（±0.1°C）
    const tempJitter = Math.random() < 0.2 ? (Math.random() < 0.5 ? -0.1 : 0.1) : 0;
    lv.temp = Number(Math.max(35.0, Math.min(41.5, b.temp + tempJitter)).toFixed(1));

    // 判定当前实时心律（窦性心律 / 窦性心动过速 / 窦性心动过缓）
    if (lv.hr > 100) {
      state.rhythmLabel = state.caseId === 'case_stemi_inf' ? '窦速·ST抬高' : '窦性心动过速';
    } else if (lv.hr < 60) {
      state.rhythmLabel = state.caseId === 'case_stemi_inf' ? '窦缓·ST抬高' : '窦性心动过缓';
    } else {
      state.rhythmLabel = state.caseId === 'case_stemi_inf' ? '窦律·ST抬高' : '窦性心律';
    }

    // 每 25 秒模拟医院监护仪自动袖带充气复测一次 NIBP
    state.autoNibpCountdown -= 1;
    if (state.autoNibpCountdown <= 0 && !state.nibpMeasuring) {
      state.autoNibpCountdown = 25;
      triggerNibpMeasure(true);
    }

    updateReadouts();
  }

  function triggerNibpMeasure(isAuto) {
    if (state.nibpMeasuring) return;
    state.nibpMeasuring = true;
    updateReadouts();
    setTimeout(() => {
      state.nibpMeasuring = false;
      const b = state.baseVitals;
      const jitterSbp = b.sbp > 0 ? Math.round((Math.random() - 0.5) * 6) : 0;
      const jitterDbp = b.dbp > 0 ? Math.round((Math.random() - 0.5) * 4) : 0;
      state.liveVitals.sbp = Math.max(0, b.sbp + jitterSbp);
      state.liveVitals.dbp = Math.max(0, b.dbp + jitterDbp);
      const now = new Date();
      state.nibpLastTime = now.toTimeString().slice(0, 5);
      if (!isAuto) state.autoNibpCountdown = 25;
      updateReadouts();
    }, isAuto ? 800 : 1100);
  }

  // 生理学 ECG 单周期波形合成（含窦律、ST抬高/压低、偶发室早 PVC、室颤 VFib）
  function synthEcg(phase, lead, caseId, isCollapsed, hr) {
    if (hr <= 0 || (isCollapsed && caseId === 'case_stemi_inf')) {
      const t = state.simTime;
      return (
        0.38 * Math.sin(t * 27 + phase * 12) +
        0.25 * Math.sin(t * 41.3) +
        0.18 * Math.cos(t * 17.7)
      ) * (lead === 'II' ? 1 : 0.75);
    }

    const g = (c, w, a) => a * Math.exp(-Math.pow((phase - c) / w, 2));

    // 偶发室性早搏 (PVC)：无 P 波、宽大畸形 QRS、T 波与主波方向相反
    if (state.isCurrentBeatPvc) {
      let pvc = 0;
      pvc += g(0.26, 0.032, lead === 'II' ? -0.95 : 0.75);
      pvc += g(0.32, 0.025, lead === 'II' ? 0.45 : -0.35);
      pvc += g(0.50, 0.065, lead === 'II' ? 0.52 : -0.40);
      return pvc;
    }

    // 正常/窦速/窦缓 P-QRS-T 波形
    let y = 0;
    y += g(0.14, 0.025, 0.13);   // 窦性 P 波
    y += g(0.24, 0.010, -0.14);  // Q 波
    y += g(0.27, 0.012, 1.05);   // R 波
    y += g(0.30, 0.012, -0.26);  // S 波
    y += g(0.49, 0.048, 0.28);   // T 波

    if (caseId === 'case_stemi_inf') {
      if (lead === 'II') {
        y += g(0.235, 0.012, -0.22);
        y += g(0.39, 0.068, 0.44); // 下壁 STEMI ST段弓背抬高
      } else {
        y += g(0.39, 0.062, -0.24); // I 导联镜像压低
      }
    } else if (caseId === 'case_pte' && lead === 'I') {
      y += g(0.305, 0.014, -0.32); // S1 加深
    } else if (caseId === 'case_dka') {
      y += g(0.49, 0.036, 0.16);
    }

    if (lead === 'I') y *= 0.82;
    return y;
  }

  function synthPleth(phase, sbp, dbp, hr) {
    if (hr <= 0 || sbp <= 30) return (Math.random() - 0.5) * 0.05;
    const pulsePressure = Math.max(15, (sbp || 120) - (dbp || 80));
    const amp = Math.max(0.32, Math.min(1.0, pulsePressure / 45));
    const p = (phase + 0.72) % 1;
    const g = (c, w, a) => a * Math.exp(-Math.pow((p - c) / w, 2));
    return amp * (g(0.22, 0.09, 0.95) + g(0.44, 0.11, 0.42) - 0.18);
  }

  function synthResp(t, rr) {
    const rate = Math.max(4, rr || 18);
    return 0.65 * Math.sin(2 * Math.PI * (rate / 60) * t);
  }

  function resizeCanvasIfNeeded() {
    if (!canvas) return false;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 40 || rect.height < 40) return false;
    const w = Math.floor(rect.width);
    const h = Math.floor(rect.height);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      clearScreen();
    }
    return true;
  }

  function clearScreen() {
    if (!ctx || !canvas) return;
    ctx.fillStyle = '#03070b';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawStaticOverlay();
    state.sweepX = 48;
  }

  function drawStaticOverlay() {
    if (!ctx || !canvas) return;
    const w = canvas.width;
    const h = canvas.height;
    const rowH = h / 4;

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(0, rowH * i);
      ctx.lineTo(w, rowH * i);
      ctx.stroke();
    }

    const labels = [
      { text: 'II  ×1  DIA', color: '#22c55e', cal: '1mV' },
      { text: 'I   ×1', color: '#22c55e', cal: '1mV' },
      { text: 'PLETH', color: '#38bdf8', cal: '' },
      { text: 'RESP', color: '#facc15', cal: '' }
    ];

    ctx.font = 'bold 10.5px Consolas, monospace';
    labels.forEach((lb, idx) => {
      const yTop = idx * rowH;
      ctx.fillStyle = lb.color;
      ctx.fillText(lb.text, 8, yTop + 14);
      ctx.strokeStyle = lb.color;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(12, yTop + rowH * 0.30);
      ctx.lineTo(8, yTop + rowH * 0.30);
      ctx.lineTo(8, yTop + rowH * 0.78);
      ctx.lineTo(12, yTop + rowH * 0.78);
      ctx.stroke();
      if (lb.cal) {
        ctx.font = '9.5px Consolas, monospace';
        ctx.fillText(lb.cal, 14, yTop + rowH * 0.56);
        ctx.font = 'bold 10.5px Consolas, monospace';
      }
    });
  }

  let prevYs = null;

  function stepFrame(ts) {
    rafId = requestAnimationFrame(stepFrame);
    if (!canvas || !ctx) return;
    if (canvas.offsetParent === null) { state.lastFrameTs = ts; return; }
    if (!resizeCanvasIfNeeded()) return;

    if (!state.lastFrameTs) state.lastFrameTs = ts;
    const dt = Math.min(0.05, (ts - state.lastFrameTs) / 1000);
    state.lastFrameTs = ts;
    if (state.frozen) return;

    const w = canvas.width;
    const h = canvas.height;
    const rowH = h / 4;
    const dx = Math.max(1, 108 * dt);
    const prevX = state.sweepX;
    let nextX = prevX + dx;
    state.simTime += dt;

    const v = state.liveVitals;
    const period = v.hr > 0 ? 60 / v.hr : 1;
    const beatIdx = Math.floor(state.simTime / period);
    const phase = (state.simTime % period) / period;

    if (v.hr > 0 && beatIdx !== state.lastBeatIdx && phase > 0.25) {
      state.lastBeatIdx = beatIdx;
      // 心梗、低氧或休克患者有一定概率出现真实偶发室性早搏 (PVC)
      const pvcProb = state.caseId === 'case_stemi_inf' ? 0.14 : (v.spo2 < 90 || v.sbp < 90 ? 0.08 : 0.015);
      state.isCurrentBeatPvc = Math.random() < pvcProb;
      if (state.isCurrentBeatPvc) state.pvcCount = Math.min(18, state.pvcCount + 1);
      playQrsBeep(v.spo2);
    }

    if (nextX >= w - 6) {
      prevYs = null;
      state.sweepX = 48;
      return;
    }

    const gapW = 16;
    ctx.fillStyle = '#03070b';
    ctx.fillRect(prevX, 0, dx + gapW, h);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(prevX, rowH * i);
      ctx.lineTo(prevX + dx + gapW, rowH * i);
      ctx.stroke();
    }

    const y0 = rowH * 0.56 - synthEcg(phase, 'II', state.caseId, state.isCollapsed, v.hr) * (rowH * 0.34);
    const y1 = rowH * 1.56 - synthEcg(phase, 'I', state.caseId, state.isCollapsed, v.hr) * (rowH * 0.34);
    const y2 = rowH * 2.55 - synthPleth(phase, v.sbp, v.dbp, v.hr) * (rowH * 0.35);
    const y3 = rowH * 3.55 - synthResp(state.simTime, v.rr) * (rowH * 0.28);
    const curYs = [y0, y1, y2, y3];
    const colors = ['#22c55e', '#22c55e', '#38bdf8', '#facc15'];

    if (prevYs) {
      for (let i = 0; i < 4; i++) {
        ctx.strokeStyle = colors[i];
        ctx.lineWidth = i < 2 ? 1.85 : 1.65;
        ctx.beginPath();
        ctx.moveTo(prevX, prevYs[i]);
        ctx.lineTo(nextX, curYs[i]);
        ctx.stroke();
      }
    }

    prevYs = curYs;
    state.sweepX = nextX;
  }

  function updateReadouts() {
    const v = state.liveVitals;
    const map = v.sbp > 0 ? Math.round((v.sbp + 2 * v.dbp) / 3) : 0;

    if (getEl('monBedLabel')) getEl('monBedLabel').textContent = `BED ${state.bedNo} · ${state.deptName}`;
    if (getEl('monClock')) getEl('monClock').textContent = new Date().toTimeString().slice(0, 8);

    if (getEl('monHR')) getEl('monHR').textContent = v.hr > 0 ? v.hr : '---';
    if (getEl('monST1')) {
      getEl('monST1').textContent = state.rhythmLabel;
      getEl('monST1').style.color = (state.isCollapsed || state.caseId === 'case_stemi_inf' || v.hr > 110) ? '#facc15' : '#4ade80';
    }
    if (getEl('monST2')) {
      getEl('monST2').textContent = state.pvcCount > 0 ? `PVC ${state.pvcCount}` : 'bpm';
    }
    if (getEl('monNIBP')) getEl('monNIBP').textContent = state.nibpMeasuring ? '测压中...' : `${v.sbp}/${v.dbp}`;
    if (getEl('monMAP')) getEl('monMAP').textContent = state.nibpMeasuring ? '--' : `MAP ${map}`;
    if (getEl('monNibpTime')) getEl('monNibpTime').textContent = state.nibpLastTime;
    if (getEl('monSpO2')) getEl('monSpO2').textContent = v.spo2;
    if (getEl('monResp')) getEl('monResp').textContent = v.rr;
    if (getEl('monT1')) getEl('monT1').textContent = v.temp.toFixed(1);

    const barBox = getEl('monPlethBars');
    if (barBox) {
      const activeBars = v.sbp <= 40 ? 1 : Math.max(2, Math.min(10, Math.round((v.spo2 - 70) / 3)));
      barBox.innerHTML = Array.from({ length: 10 }, (_, idx) => {
        const filled = 10 - idx <= activeBars;
        return `<span class="pleth-seg ${filled ? 'on' : ''}"></span>`;
      }).join('');
    }

    const alarmEl = getEl('monAlarmBanner');
    if (alarmEl) {
      const alarms = [];
      let isRed = false;
      if (state.isCollapsed || v.hr === 0) { alarms.push('*** CODE BLUE'); isRed = true; }
      if (v.spo2 < 88) { alarms.push('*** SPO2 LOW'); isRed = true; }
      else if (v.spo2 < 94) { alarms.push('** SPO2 LOW'); }
      if (v.sbp < 85) { alarms.push('*** NIBP SHOCK'); isRed = true; }
      else if (v.sbp < 95) { alarms.push('** NIBP LOW'); }
      if (v.hr > 130) { alarms.push('*** SINUS TACHY'); isRed = true; }
      else if (v.hr > 105) { alarms.push('** 窦性心动过速'); }
      else if (v.hr > 0 && v.hr < 58) { alarms.push('** 窦性心动过缓'); }
      if (state.caseId === 'case_stemi_inf') { alarms.push('** ST抬高'); }

      if (alarms.length === 0) {
        alarmEl.className = 'mon-alarm ok';
        alarmEl.textContent = '窦性心律 · 正常';
      } else {
        alarmEl.className = `mon-alarm ${isRed ? 'red' : 'yellow'} ${state.silenced ? 'silenced' : ''}`;
        alarmEl.textContent = (state.silenced ? '🔇 ' : '') + alarms.slice(0, 2).join(' | ');
      }
    }
  }

  function init() {
    canvas = getEl('monitorCanvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');

    const btnSilence = getEl('btnMonSilence');
    if (btnSilence) {
      btnSilence.addEventListener('click', () => {
        state.silenced = !state.silenced;
        btnSilence.classList.toggle('active', state.silenced);
        btnSilence.textContent = state.silenced ? '🔇已消音' : '消音';
        updateReadouts();
      });
    }

    const btnFreeze = getEl('btnMonFreeze');
    if (btnFreeze) {
      btnFreeze.addEventListener('click', () => {
        state.frozen = !state.frozen;
        btnFreeze.classList.toggle('active', state.frozen);
        btnFreeze.textContent = state.frozen ? '▶继续' : '冻结';
      });
    }

    const btnNibp = getEl('btnMonNibp');
    if (btnNibp) {
      btnNibp.addEventListener('click', () => triggerNibpMeasure(false));
    }

    const btnBeep = getEl('btnMonBeep');
    if (btnBeep) {
      btnBeep.addEventListener('click', () => {
        state.beepEnabled = !state.beepEnabled;
        btnBeep.classList.toggle('active', state.beepEnabled);
        btnBeep.textContent = state.beepEnabled ? '🔊音效开' : '🔈音效';
      });
    }

    const btnZoom = getEl('btnMonZoom');
    const bezel = getEl('monitorBox');
    if (btnZoom && bezel) {
      btnZoom.addEventListener('click', () => {
        const zoomed = bezel.classList.toggle('zoomed');
        btnZoom.classList.toggle('active', zoomed);
        btnZoom.textContent = zoomed ? '✕还原' : '⛶放大';
        setTimeout(() => clearScreen(), 30);
      });
    }

    setInterval(tickPhysiology, 1000);
    if (!rafId) rafId = requestAnimationFrame(stepFrame);
  }

  function sync(session, caseObj, deptLabel, bedIdx) {
    if (!session || !caseObj) return;
    const caseChanged = state.caseId !== caseObj.id;
    state.baseVitals = { ...session.vitals };
    state.liveVitals = {
      hr: session.vitals.hr,
      sbp: session.vitals.sbp,
      dbp: session.vitals.dbp,
      spo2: session.vitals.spo2,
      rr: session.vitals.rr,
      temp: session.vitals.temp
    };
    state.caseId = caseObj.id;
    state.deptName = deptLabel || '急诊科';
    state.bedNo = bedIdx || 1;
    state.isCollapsed = Boolean(session.isCollapsed);
    if (caseChanged) {
      state.frozen = false;
      state.silenced = false;
      state.pvcCount = 0;
      state.autoNibpCountdown = 25;
      state.nibpLastTime = new Date().toTimeString().slice(0, 5);
      if (getEl('btnMonFreeze')) { getEl('btnMonFreeze').classList.remove('active'); getEl('btnMonFreeze').textContent = '冻结'; }
      if (getEl('btnMonSilence')) { getEl('btnMonSilence').classList.remove('active'); getEl('btnMonSilence').textContent = '消音'; }
      clearScreen();
    }
    tickPhysiology();
  }

  window.ClinSim.BedsideMonitor = { init, sync, clearScreen };
})();
