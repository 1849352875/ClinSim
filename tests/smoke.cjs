const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root=path.resolve(__dirname,'..');
global.window=global;
for(const file of ['exams_catalog','catalog','cases','special_cases','ai_engine','station','assessment','case_text','invite']){
  vm.runInThisContext(fs.readFileSync(path.join(root,'js',file+'.js'),'utf8'),{filename:file});
}
let checks=0;
const cases=[...ClinSim.DEFAULT_CASES,...ClinSim.SPECIAL_CASES];
for(const c of cases){
  const parsed=ClinSim.CaseText.compile(ClinSim.CaseText.describe(c));
  assert.deepEqual(parsed.errors,[],c.id);
  for(const scene of ['outpatient','emergency','inpatient']){
    for(const mode of ['learn','osce']){
      const code=ClinSim.Invite.encode(c,scene,mode);
      assert.ok(code);
      assert.deepEqual(ClinSim.Invite.decode(code),{caseId:c.id,scene,mode});
      assert.deepEqual(ClinSim.Invite.fromLocation({hash:'#challenge='+code}),{caseId:c.id,scene,mode});
      checks++;
    }
  }
}
assert.equal(ClinSim.Invite.decode('invalid'),null);
assert.equal(ClinSim.Invite.encode({id:'custom_test'},'emergency','osce'),null);
assert.ok(ClinSim.CaseText.compile('主诉：腹痛').errors.length);
const code=ClinSim.Invite.encode(cases[0],'emergency','osce');
const share=ClinSim.Invite.shareText(code,{protocol:'https:',origin:'https://example.org',pathname:'/clinsim/'});
assert.ok(share.includes('https://example.org/clinsim/#challenge='+code));
assert.ok(!share.includes(cases[0].groundTruth.diagnosisName));
const local=ClinSim.Invite.shareText(code,{protocol:'file:',pathname:'E:/private/index.html'});
assert.ok(!local.includes('E:/private'));
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
for(const [,file] of html.matchAll(/<script src="([^"]+)"/g))assert.ok(fs.existsSync(path.join(root,file)),file);
for(const f of fs.readdirSync(path.join(root,'js')).filter(f=>f.endsWith('.js')))new vm.Script(fs.readFileSync(path.join(root,'js',f),'utf8'),{filename:f});
console.log('PASS: '+cases.length+' case text roundtrips; '+checks+' invite combinations; static assets and JS syntax.');
