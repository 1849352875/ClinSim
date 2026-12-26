window.ClinSim.Invite = (() => {
  const C=window.ClinSim;
  const cases=()=>[...C.DEFAULT_CASES,...(C.SPECIAL_CASES||[])];
  // Stable opaque public IDs independent of the case title; this is not anti-cheat security.
  const ids={case_stemi_inf:'7K',case_appendicitis:'2M',case_pte:'9R',case_ugib:'4D',case_dka:'8Q',case_covid19:'3N',case_ebola:'6F',case_dengue:'5J',case_varicella:'1T',case_chikungunya:'0V',case_plague:'2X'};
  const scenes={O:'outpatient',E:'emergency',I:'inpatient'};
  const modes={L:'learn',S:'osce'};
  function encode(c,scene,mode){
    const code=cases().some(x=>x.id===c.id)?ids[c.id]:null,s=Object.keys(scenes).find(k=>scenes[k]===scene),m=Object.keys(modes).find(k=>modes[k]===mode);
    return code&&s&&m?'CS1-'+code+'-'+s+m:null;
  }
  function decode(raw){
    const match=String(raw||'').trim().toUpperCase().match(/^CS1-([0-9A-Z]{2})-([OEI])([LS])$/);
    if(!match)return null;
    const c=cases().find(x=>ids[x.id]===match[1]);
    return c?{caseId:c.id,scene:scenes[match[2]],mode:modes[match[3]]}:null;
  }
  function fromLocation(loc){
    if(!loc.hash.startsWith('#challenge='))return null;
    try{return decode(decodeURIComponent(loc.hash.slice(11)));}catch{return null;}
  }
  function shareText(code,loc){
    const online=/^https?:$/.test(loc.protocol);
    const link=online?loc.origin+loc.pathname+'#challenge='+encodeURIComponent(code):'';
    return ['临床诊疗模拟器 · 同病例挑战',link?'打开挑战：'+link:'打开你自己的临床诊疗模拟器，在「邀请同学」输入挑战码。','挑战码：'+code,'各自在本机完成，结束后分享成绩卡。请勿提前查看答案。'].join('\n');
  }
  return {encode,decode,fromLocation,shareText};
})();
