window.ClinSim.Assessment = (() => {
  const {Station,EXAMS,MEDICATIONS,RESCUE_ACTIONS,DISPOSITIONS}=window.ClinSim;
  const $=id=>document.getElementById(id);
  const name=(arr,id)=>arr.find(x=>x.id===id)?.name||id;
  const fraction=(max,n,total)=>total?Math.round(max*n/total):max;
  const key='clinsim_reviews_v1';
  function score(c,s,diagnosis,judgment,dispOk,drgDiff){
    const cfg=Station.config(c), gt=c.groundTruth;
    const rows=[];
    function add(label,max,points,notes){
      const got=Math.max(0,Math.min(max,points));
      rows.push({label,max,got,lost:max-got,notes:notes.filter(Boolean)});
    }
    const missed=c.interviewTopics.filter(t=>!s.askedTopics.has(t.id));
    add('问诊',20,fraction(20,c.interviewTopics.length-missed.length,c.interviewTopics.length),missed.map(x=>'遗漏 · '+x.label));
    const absent=cfg.key.filter(k=>!s.physical[k]);
    add('查体',15,fraction(15,cfg.key.length-absent.length,cfg.key.length),absent.map(x=>'漏查 · '+Station.steps[x]));
    const needed=gt.requiredExams.filter(k=>!k.startsWith('pe_'));
    const missing=needed.filter(k=>!s.orderedExams.some(e=>e.examId===k));
    const excess=[...s.orderedExams,...s.pending].filter(e=>gt.unnecessaryExams?.includes(e.examId));
    add('辅助检查',15,fraction(15,needed.length-missing.length,needed.length)-3*excess.length,
      [...missing.map(x=>'缺少报告 · '+name(EXAMS,x)),...excess.map(e=>'非必要 · '+e.name+' ¥'+e.cost+'（扣 3）')]);

    // Match the candidate's ranked list against evidence from revealed findings.
    const ranked=$('rankInput').value.split(/[\n，,、;；>＞]/).map(x=>x.trim()).filter(Boolean);
    const pool=c.differentialPool.filter(d=>d.id!==gt.diagnosisId).map(d=>{
      const hits=d.expected.filter(id=>s.revealedSymptoms.has(id)).length;
      const excluded=d.excluding?.some(id=>s.revealedSymptoms.has(id));
      return {...d,weight:excluded?-1:hits/Math.max(d.expected.length,1)};
    }).sort((a,b)=>b.weight-a.weight);
    const norm=x=>x.toLowerCase().replace(/急性|慢性|重症|社区获得性|[\s\d.、]/g,'');
    const used=new Set();
    const picks=ranked.map(x=>{
      const d=pool.find(y=>y.name.split(/[（）() /]/).some(z=>norm(z).length>=2&&norm(x).length>=2&&(norm(z).includes(norm(x))||norm(x).includes(norm(z)))));
      if(!d||used.has(d.id))return null;
      used.add(d.id);return d;
    });
    const n=Math.min(pool.length,2);
    const rankScore=fraction(5,picks.slice(0,n).filter((p,i)=>p&&p.weight===pool[i].weight).length,n);
    const first=diagnosis.split(/[，,、;；\n]/)[0];
    const valid=judgment.isValid&&!/排除|否认|不是|不考虑|并非/.test(first)&&
      window.ClinSim.AIEngine.evaluateDiagnosisOffline(c,first,'').isValid;
    const bonus=judgment.matchedBonus.length+judgment.missedBonus.length;
    const main=valid?Math.max(0,16+fraction(4,judgment.matchedBonus.length,bonus)-2*judgment.wrongMixed.length):0;
    add('诊断',25,main+rankScore,[
      '主诊断与合并症 '+main+'/20 · '+diagnosis+' · 参考 '+gt.diagnosisName,
      ...judgment.missedBonus.map(x=>'未提及 · '+x),...judgment.wrongMixed.map(x=>'混入 · '+x),
      '鉴别排序 '+rankScore+'/5 · '+(ranked.join(' → ')||'未填写'),
      '按已发现线索排序，前两位计分，同权重可交换 · '+pool.map(d=>d.name+'（'+(d.weight<0?'已排除':Math.round(d.weight*100)+'%')+'）').join(' → ')
    ]);

    const missingRx=gt.requiredMeds.filter(k=>!s.selectedMeds.has(k));
    const contraindications=(gt.contraindicatedMeds||[]).filter(x=>s.exposure.has(x.id));
    // Station-specific overrides precede a generic phase sort. Preserve ties.
    const phase=id=>({rescue_intubate:'A',rescue_cricothyroid:'A',rescue_icp:'D',rescue_bio_isolation:'防护'}[id]||
      ({ab_airway:'B',c_circ:'C',blood_hemo:'C'}[RESCUE_ACTIONS.find(x=>x.id===id)?.cat]||'其他'));
    const required=[...(c.deterioration?.requiredRescue||[])];
    if(!required.includes('rescue_defib')&&!required.includes('rescue_bio_isolation')){
      required.sort((a,b)=>phase(a).localeCompare(phase(b)));
    }
    const actions=s.hadCollapse?s.rescues.slice(s.rescueStart).map(x=>x.rescueId):[];
    const orderOK=required.every((x,i)=>actions.indexOf(x)>=0&&(!i||actions.indexOf(x)>actions.indexOf(required[i-1])));
    const rescueLost=s.hadCollapse&&!orderOK?4:0;
    const medMax=s.hadCollapse?9:13;
    const showSeq=ids=>ids.map(id=>'['+phase(id)+'] '+name(RESCUE_ACTIONS,id)).join(' → ');
    add('治疗 / 抢救',15,fraction(medMax,gt.requiredMeds.length-missingRx.length,gt.requiredMeds.length)
      +(dispOk?2:0)+(s.hadCollapse?4-rescueLost:0)-contraindications.length*10-s.interactions.size*3,[
      ...missingRx.map(k=>'漏开 · '+name(MEDICATIONS,k)),...contraindications.map(x=>'禁忌（扣 10）· '+name(MEDICATIONS,x.id)+' · '+x.reason),
      ...Array.from(s.interactions,x=>'相互作用需复核（扣 3）· '+x),
      !dispOk&&'去向或转科不符（扣 2）· '+name(DISPOSITIONS,gt.idealDisposition),
      s.hadCollapse?'ABCDE 站内关键顺序'+(orderOK?'符合':'不符（扣 4）')+' · 参考 '+showSeq(required)+' · 实际 '+showSeq(actions):'未触发抢救，顺序不计分'
    ]);
    const missingComm=Station.items.filter(([k])=>!s.evidence[k]);
    add('沟通人文',5,Math.floor(5*(8-missingComm.length)/8),missingComm.map(([k])=>'缺失 · '+k));
    add('时间',3,s.expired?0:s.notified?2:3,[
      '实际 '+Station.duration(s.realSec)+' · 推荐 '+Station.duration(cfg.goalSec)+' · 硬时限 '+Station.duration(cfg.limitSec)+' · '+(s.expired?'已超时':s.notified?'已到推荐时长':'未超时')
    ]);
    add('DRG',2,drgDiff>=0?2:drgDiff>=-gt.drgBenchmarkCost*.1?1:0,[(drgDiff>=0?'结余':'超支')+' ¥'+Math.abs(drgDiff)+' · 标杆 ¥'+gt.drgBenchmarkCost]);
    return {version:1,date:new Date().toISOString(),caseId:c.id,title:c.title,valid,rows,total:rows.reduce((a,x)=>a+x.got,0),
      diagnosis,ranked,realSec:s.realSec,goalSec:cfg.goalSec,limitSec:cfg.limitSec,expired:!!s.expired,drgDiff,
      evidence:s.evidence,physical:s.physical,timeline:s.timeline.slice().reverse(),observations:s.observations};
  }
  function medication(s,id){
    s.exposure.add(id);
    if(!s.selectedMeds.has('med_paxlovid'))return;
    // Pfizer label, interaction table, https://labeling.pfizer.com/ShowLabeling.aspx?id=16474
    for(const [k,label] of [['med_amiodarone','胺碘酮'],['med_statin','阿托伐他汀']]){
      if(s.selectedMeds.has(k))s.interactions.add('Paxlovid + '+label);
    }
  }
  function summary(r,esc){
    return '<div class="stationBox">'+r.rows.map(x=>`<details ${x.lost?'open':''}><summary>${esc(x.label)}　${x.got} / ${x.max}　${x.lost?'−'+x.lost:'✓'}</summary>${x.notes.map(t=>'<div>'+esc(t)+'</div>').join('')||'未扣分'}</details>`).join('')+
      (r.consults||[]).map(x=>'<div>'+esc(x.dept)+' · '+esc(x.note)+'</div>').join('')+
      '<details><summary>沟通原话</summary>'+Object.entries(r.evidence).map(([k,v])=>'<div>'+esc(k)+' · '+esc(v.text)+'</div>').join('')+'</details></div>';
  }
  function read(){
    const data=JSON.parse(localStorage.getItem(key)||'[]');
    if(!Array.isArray(data))throw Error('错题本格式异常');
    return data;
  }
  function save(r){
    localStorage.setItem(key,JSON.stringify([r,...read()]));
  }
  function text(records){
    return records.map(r=>[
      'OSCE 教学复盘：'+r.title,
      '日期：'+new Date(r.date).toLocaleString(),
      '综合成绩：'+r.total+'/100',
      '提交诊断：'+(r.diagnosis||'未填写'),
      '鉴别排序：'+(r.ranked||[]).join(' → '),
      '各项评分与失分原因：',
      ...r.rows.flatMap(x=>[x.label+'：'+x.got+'/'+x.max+'（扣 '+x.lost+' 分）',...(x.notes||[]).map(n=>'  - '+n)]),
      '会诊：',...(r.consults||[]).map(x=>x.dept+'：'+x.note),
      '操作时间线：',...(r.timeline||[]).map(x=>'+'+x.min+' 分 · '+x.text),
      '沟通记录：',...Object.entries(r.evidence||{}).map(([k,v])=>k+'：'+v.text),
      '请根据上述已记录的学习过程分析失分原因、知识盲点和训练计划，不编造未记录的操作。'
    ].join('\n')).join('\n\n'+'—'.repeat(24)+'\n\n');
  }
  async function copyBook(records){
    const content=text(records);
    try{await navigator.clipboard.writeText(content);}
    catch{const t=document.createElement('textarea');t.value=content;document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();if(!ok){alert('复制失败，请重试');return;}}
    alert('已复制复盘文字，可粘贴给 AI 分析。');
  }
  function download(records){
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(records,null,2)],{type:'application/json'}));
    a.download='OSCE-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  }
  function book(esc){
    const list=read();
    $('reviewList').innerHTML=list.map(r=>`<details class="stationBox"><summary>${esc(r.title)} · ${r.total}/100 · ${new Date(r.date).toLocaleString()}</summary>${summary(r,esc)}<details><summary>操作时间线</summary>${r.timeline.map(t=>'<div>+'+t.min+' 分 · '+esc(t.text)+'</div>').join('')}</details></details>`).join('')||'暂无 OSCE 记录';
    $('exportBook').disabled=!list.length;
    $('exportBook').onclick=()=>copyBook(list);
  }
  return {score,summary,save,book,download,text,medication};
})();
