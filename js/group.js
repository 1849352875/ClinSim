// Local pass-the-screen OSCE. The examiner, not AI, marks observed actions.
window.ClinSim.Group = (() => {
  const $=id=>document.getElementById(id);
  const {Station,Assessment,EXAMS,MEDICATIONS,RESCUE_ACTIONS}=window.ClinSim;
  function start(c){
    const dialog=$('groupDialog'), panel=$('roleView'), cfg=Station.config(c), gt=c.groundTruth;
    const lookup=(list,id)=>list.find(x=>x.id===id)?.name||id;
    const sections=[
      ['问诊',20,c.interviewTopics.map(t=>t.label)],
      ['查体',15,cfg.key.map(id=>Station.steps[id])],
      ['辅助检查',15,gt.requiredExams.filter(id=>!id.startsWith('pe_')).map(id=>lookup(EXAMS,id))],
      ['诊断',25,[gt.diagnosisName,'鉴别排序与依据合理']],
      ['治疗与抢救',15,[...gt.requiredMeds.map(x=>lookup(MEDICATIONS,x)),...(c.deterioration?.requiredRescue||[]).map(x=>lookup(RESCUE_ACTIONS,x)),'抢救顺序或稳定患者去向合理']],
      ['沟通',5,Station.items.map(x=>x[0])],['DRG',2,['费用控制合理']]
    ];
    const marked=new Set(),begin=Date.now();
    let notes='',result=null,seconds=0;
    function tick(){
      seconds=Math.max(seconds,Math.floor((Date.now()-begin)/1000));
      $('groupTime').textContent='已用 '+Station.duration(seconds)+' · 推荐 '+Station.duration(cfg.goalSec)+' / 上限 '+Station.duration(cfg.limitSec)+(seconds>=cfg.limitSec?' · 超时':'');
    }
    function line(text){const p=document.createElement('p');p.textContent=text;panel.append(p);}
    function render(role){
      panel.replaceChildren();
      if(role==='operator'){
        line(c.patient.gender+' · '+c.patient.age+'岁 · '+c.patient.arrival);
        line('与标准化病人面对面完成本站，口述操作。考官负责记录。');
        const input=document.createElement('textarea');
        input.className='text-ctrl full-width';input.placeholder='记录判断及处置';input.rows=6;input.value=notes;
        input.oninput=()=>{notes=input.value;};panel.append(input);
      }else if(role==='patient'){
        line(c.patient.persona);
        for(const t of c.interviewTopics)line(t.label+'　'+t.patientReply);
      }else if(role==='judge'){
        line('操作者记录 · '+(notes||'未填写'));
        sections.forEach(([label,max,items],i)=>{
          line(label+' / '+max);
          items.forEach((text,j)=>{
            const row=document.createElement('label'),box=document.createElement('input'),id=i+'-'+j;
            box.type='checkbox';box.checked=marked.has(id);box.onchange=()=>box.checked?marked.add(id):marked.delete(id);
            row.append(box,' '+text);row.style.display='block';panel.append(row);
          });
        });
        const finish=document.createElement('button');finish.textContent='结束并生成评分表';finish.className='btn btn-primary';
        finish.onclick=()=>{
          tick();clearInterval(timer);
          const scores=sections.map(([label,max,items],i)=>{
            const checks=items.map((text,j)=>({text,done:marked.has(i+'-'+j)}));
            return {label,max,checks,got:items.length?Math.round(max*checks.filter(x=>x.done).length/items.length):max};
          });
          scores.push({label:'时间',max:3,got:seconds>=cfg.limitSec?0:seconds>=cfg.goalSec?2:3});
          result={title:c.title,notes,seconds,scores,total:scores.reduce((n,x)=>n+x.got,0)};
          panel.replaceChildren();line('考官评分 · '+result.total+' / 100');
          scores.forEach(x=>line(x.label+'　'+x.got+' / '+x.max));
          const out=document.createElement('button');out.className='btn btn-primary';out.textContent='复制小组评分文字';
          out.onclick=async()=>{const text=['临床诊疗模拟器 · 小组评分',result.title,'综合成绩：'+result.total+'/100','耗时：'+Station.duration(result.seconds),...result.scores.map(x=>x.label+'：'+x.got+'/'+x.max),'操作者记录：'+result.notes].join('\n');try{await navigator.clipboard.writeText(text);}catch{const t=document.createElement('textarea');t.value=text;document.body.append(t);t.select();document.execCommand('copy');t.remove();}};panel.append(out);
        };panel.append(finish);
      }else line('请将屏幕交给下一位参与者，再选择身份。');
      panel.scrollTop=0;
    }
    $('roleBar').onclick=e=>{if(!result&&e.target.dataset.role)render(e.target.dataset.role);};
    const timer=setInterval(tick,500);
    dialog.onclose=()=>{clearInterval(timer);panel.replaceChildren();$('roleBar').onclick=null;};
    tick();render('operator');dialog.showModal();
  }
  return {start};
})();
