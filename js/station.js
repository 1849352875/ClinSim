// Single-station data. Keys refer to existing cases, never to their display order.
window.ClinSim.Station = (() => {
  const $ = id => document.getElementById(id);
  const steps = {
    look:'全身 · 视诊', chest:'胸部 · 视诊', heart:'心脏 · 听诊', lung:'肺部 · 听诊',
    chestP:'胸部 · 触诊', chestK:'胸部 · 叩诊', abdomen:'腹部 · 视诊', bowel:'腹部 · 听诊',
    fluid:'腹部 · 叩诊', press:'腹部 · 触诊', special:'腹部 · 特殊试验', rectal:'直肠 · 指诊',
    leg:'下肢 · 视诊及测量', calf:'下肢 · 触诊', skin:'皮肤 · 视诊', cuff:'上肢 · 束臂试验',
    joint:'关节 · 视诊', motion:'关节 · 触诊及活动度', mental:'神经 · 意识', pupil:'神经 · 瞳孔',
    motor:'神经 · 肌力', reflex:'神经 · 反射'
  };
  // [system, exam tracks, pitfall, target minutes, limit minutes, required findings, optional findings]
  const cases = {
    stemi_inf:['循环','执医 规培 考研','非典型主诉',8,12,{look:'苍白、湿冷大汗',heart:'心率56次/分，心音低钝',lung:'双肺清，未闻及干湿啰音'},{abdomen:'腹平坦',press:'腹软，无固定压痛、反跳痛或肌紧张',bowel:'肠鸣音正常'}],
    appendicitis:['消化','执医 考研','育龄期鉴别',8,10,{press:'右下腹麦氏点压痛，反跳痛、局部肌紧张',bowel:'肠鸣音减弱',special:'结肠充气、腰大肌试验阳性'},{abdomen:'腹平坦'}],
    pte:['呼吸','规培 考研','术后风险',8,12,{leg:'右小腿周径较左侧大3.5 cm',calf:'右腓肠肌轻压痛，皮温略高',lung:'呼吸音粗，无明显干湿啰音'},{heart:'肺动脉瓣区第二心音亢进分裂'}],
    ugib:['消化','执医 规培','用药史',8,12,{look:'睑结膜、口唇、甲床苍白，皮肤湿凉',press:'剑突下轻度压痛，无反跳痛及肌紧张',rectal:'pe_dre'},{bowel:'肠鸣音活跃',fluid:'移动性浊音阴性',abdomen:'腹平'}],
    dka:['内分泌','执医 规培 考研','停药史',9,12,{look:'眼窝凹陷，舌干',chest:'深大呼吸，30次/分',press:'全腹轻度弥漫压痛，无反跳痛、板状腹'},{bowel:'肠鸣音减弱'}],
    covid19:['呼吸','规培','主诉与体征不符',7,10,{chest:'呼吸略促，24次/分',lung:'双肺下野及背侧散在吸气末细湿啰音'},{heart:'心率106次/分，律齐'}],
    ebola:['感染','规培','旅居史',7,10,{look:'重病容、脱水、结膜充血、牙龈渗血',skin:'躯干散在淡红斑丘疹，针眼渗血'}],
    dengue:['感染','执医 规培','预警征象',8,11,{look:'颜面、颈部及前胸潮红',skin:'四肢皮疹及少量出血点',cuff:'pe_tourniquet'}],
    varicella:['感染','执医 考研','免疫状态',7,10,{skin:'pe_derm',chest:'呼吸略促'}],
    chikungunya:['感染','执医','相似疾病鉴别',7,10,{joint:'腕、近端指间及踝关节对称性肿胀',motion:'皮温微高，压痛剧烈，活动受限',cuff:'pe_tourniquet'}],
    plague:['感染','规培','暴露史',6,9,{look:'口唇及甲床发绀',chest:'呼吸窘迫，32次/分',lung:'仅闻及少量散在湿啰音'}]
  };
  function config(c) {
    const [system,tracks,trap,goal,limit,key,other] = cases[c.id.replace(/^case_/,'')] || ['综合','执医 规培','综合评估',8,12,{mental:null}];
    const goalSec = Math.max(1,Number(c.osce?.recommendedSec)||goal*60);
    return {system,tracks,trap,goalSec,limitSec:Math.max(goalSec+1,Number(c.osce?.limitSec)||limit*60),
      key:c.osce?.requiredSteps || Object.keys(key), findings:{...other,...key,...c.osce?.findings}};
  }
  function examine(c,s,id) {
    if (!Object.hasOwn(steps,id)||s.physical[id]) return;
    let value = config(c).findings[id];
    if (id==='mental') value=s.vitals.gcs;
    if (value?.startsWith('pe_')) value=c.examResults[value]?.summary;
    s.physical[id]={label:steps[id],value:value||'未提供此项体征，不作阴性判断',min:s.elapsedMin};
    return s.physical[id];
  }
  function renderSteps(s,strict,esc) {
    $('stepList').innerHTML=Object.entries(steps).map(([id,name])=>
      `<button type="button" class="subtab-btn" data-step="${id}" ${s.settled||s.physical[id]?'disabled':''}>${s.physical[id]?'✓ ':''}${name}</button>`).join('');
    $('physicalNotes').innerHTML=Object.values(s.physical).map(x=>`<span class="symptom-chip revealed">${x.label} · ${esc(x.value)}</span>`).join('');
    $('stepPanel').open=s.showSteps;
  }
  function script(c,q,model) {
    const topics=c.interviewTopics.filter(t=>t.keywords.some(k=>q.includes(k)) || q===t.label);
    const selected=model? topics.filter(t=>model.unlockedTopicIds.includes(t.id)):topics;
    const matches=selected.length?selected:topics;
    return {reply:matches.map(t=>t.patientReply).join(' ')||'我不太清楚。',
      unlockedTopicIds:matches.map(t=>t.id),unlockedSymptomIds:matches.flatMap(t=>t.unlocks||[])};
  }
  function duration(seconds){
    return [Math.floor(seconds/60),seconds%60].map(v=>String(v).padStart(2,'0')).join(':');
  }
  function tick(c,s,notify){
    const {goalSec,limitSec}=config(c);
    const sec=Math.max(s.realSec,Math.floor((Date.now()-s.started)/1000));
    s.realSec=sec;
    const late=sec>=limitSec;
    const el=$('stationTime');
    el.textContent=(late?'超时 ':'剩余 ')+duration(Math.abs(limitSec-sec))+' · 推荐 '+duration(goalSec)+' / 上限 '+duration(limitSec);
    el.style.color=late?'#e34954':sec>=goalSec?'#d18b16':'var(--primary)';
    if(sec>=goalSec&&!s.notified){
      s.notified=true;
      if(!late)notify('已到推荐时长，注意剩余时间','warn');
    }
    if(late&&!s.expired){
      s.expired=true;
      notify('已到硬时限，时间分归零。仍可完成处置和结案。','danger');
      return true;
    }
    return false;
  }
  const items = [
    ['过敏史',/过敏|不耐受/],
    ['既往史',/既往|病史|基础病|慢性病|以前.{0,8}(病|住院|手术)/],
    ['用药史',/用药|服药|吃.{0,6}药|服用|停药|在用什么药/],
    ['告知检查目的',/(检查|拍片|抽血|心电图|CT|化验|超声).{0,16}(为了|明确|了解|排除|判断|看看|评估)|(?:为了|排除|评估|判断).{1,18}(检查|抽血|心电图|化验|CT|超声)/i],
    ['隐私保护',/保护.{0,4}隐私|保密|拉上.{0,3}帘|遮挡|请.{0,5}回避/],
    ['共情',/理解.{0,8}(您|你|感受)|很难受|辛苦了|我会陪|别担心|别紧张|一定很疼/],
    ['解释病情',/(目前|检查结果|初步|病情|症状|我).{0,10}(提示|考虑|可能是|说明|意味着|比较严重).{0,25}/],
    ['征求同意或告知坏消息',/是否同意|您同意|你同意|征得.{0,5}同意|愿意接受|可以.{0,8}(检查|操作|查体)吗|很遗憾|有个坏消息/]
  ];
  function communicate(s,q){
    const parts=q.split(/[，。！？；,!?;]/).filter(x=>!/(不问|不想问|不必|无需|不用|不需要|不打算|拒绝|不保护|不解释|不同意)/.test(x));
    for(const [label,re] of items){
      if(!s.evidence[label]&&parts.some(x=>re.test(x)))s.evidence[label]={min:s.elapsedMin,text:q};
    }
  }
  return {communicate,items,duration,tick,script,config,steps,examine,renderSteps};
})();
