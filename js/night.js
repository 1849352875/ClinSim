// Standalone fictional scenario. No access to station scores or patient records.
(() => {
  const scenes=[
    ['02:14','三号门外','玻璃门被拍得发白。保安说外面全是丧尸。有人隔着门，一遍遍背出自己的住院号。',[
      ['接通门禁对讲，核对腕带','门外是失踪的护工小乔。她说还有人困在电梯里。',1,1,'乔'],
      ['用备用灯照亮侧门，让人群分流','门口空出一条通道。灯管烧坏了一支。',2,-1,'路'],
      ['放下卷帘，先清点病区','病区少了两个人。你没能听清门外最后一句话。',0,0,'清点']]],
    ['02:19','谁先离开','转运车只有一个空位。七床能自己走，一直在喊疼。九床原本能对答，现在叫她没有反应。',[
      ['呼叫急救组优先评估九床，安排同事陪七床','急救组接走九床。七床把她遗落的助听器交给你。',2,0,'九床'],
      ['先把七床送走，回来再联系九床','走廊安静了。接班护士发现九床还在原地等。',-1,0,'七床']]],
    ['02:23','应急电源','整层熄灯。只剩一组移动电源。西梯的求救铃和床旁监护同时失去了声音。',[
      ['维持监护，派人步行联系值班室','监护屏重新亮起，联络员带走了电梯位置。',1,-1,'监护'],
      ['给对讲机供电，安排专人留守床旁','西梯传来两个声音。其中一个是孩子。',1,0,'电梯']]],
    ['02:27','门后的声音','家属问你，电梯里的孩子是不是她的女儿。广播里有人喊，被咬过的人一律不许上车。',[
      ['说明尚未核实，留下姓名并约定回报地点','她把女儿的昵称写在你袖口，还告诉你西梯旁有条连廊。',2,0,'约定'],
      ['保证孩子已经上车，请她立刻离开','她在车上没有找到孩子。无线电里传来争吵声。',-2,0,'失信'],
      ['请联络员陪她一起核对转运名单','两份名单对不上。她决定留在接应点。',1,1,'名单']]],
    ['02:34','最后一趟车','地下车库的闸门开始变形。司机只肯再等一分钟。你手里还有一份没写完的交接单。',[
      ['交接患者变化、去向和仍未核实的人名','司机把名单夹在遮阳板上。车灯亮了。',2,0,'交班'],
      ['将名单留在原地，跟着车队撤离','无线电响了三次。下一班不知道还有谁没出来。',0,0,'撤离']]]
  ];
  document.addEventListener('DOMContentLoaded',()=>{
    const dialog=document.getElementById('nightDialog'), panel=document.getElementById('nightPanel');
    let log,power,trust;
    function draw(){
      const i=log.length,scene=scenes[i],flags=log.map(x=>x[4]);
      const found=flags.includes('乔')||flags.includes('电梯')||power>=3;
      const good=found&&power>0&&flags.includes('九床')&&flags.includes('交班')&&trust>=7;
      const title=good?'天亮之前':trust>=4?'剩下的名字':'无人接听';
      const ending=power===0?'电台断电了。你把最后一张交接单塞进司机手里，西梯的消息没能传回来。':good?'车开上江桥时，电台里传来一声很轻的“妈妈”。九床的助听器还在你的口袋里。':trust>=4?'天快亮了。接应点的白板上还有两个没有打勾的名字。':'车里没有人说话。三号门的呼叫灯一直亮到电池耗尽。';
      panel.innerHTML=`<small>夜班档案　/　${scene?scene[0]:'05:41'}　 ·　备用电源 ${power}　 ·　信任 ${trust}</small>
        <h2>${scene?scene[1]:title}</h2>
        ${i?'<blockquote>'+log[i-1][1]+'</blockquote>':''}
        <p>${scene?scene[2]:ending}</p>
        ${i===4&&found?'<p>联络员确认了西梯的位置。还有机会把消息交给下一班。</p>':''}
        ${scene?scene[3].map(([label],j)=>'<button data-pick="'+j+'">'+label+'</button>').join(''):
          '<details open><summary>值班记录</summary>'+log.map((x,j)=>'<p>'+scenes[j][0]+'　'+x[0]+'<br>'+x[1]+'</p>').join('')+'</details><button data-reset>重新值班</button>'}`;
    }
    function reset(){log=[];power=2;trust=0;draw();}
    document.getElementById('nightStart').onclick=()=>{reset();dialog.showModal();};
    panel.onclick=e=>{
      const button=e.target.closest('button');if(!button)return;
      if(button.hasAttribute('data-reset'))return reset();
      const choice=scenes[log.length][3][Number(button.dataset.pick)];
      log.push(choice);trust+=choice[2];power+=choice[3];draw();dialog.scrollTop=0;
    };
  });
})();
