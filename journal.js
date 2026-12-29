'use strict';
const $ = id => document.getElementById(id);
const months = 'January February March April May June July August September October November December'.split(' ');
const tier = n => n >= 10 ? 'Gold' : n >= 7 ? 'Silver' : n >= 3 ? 'Bronze' : '';
const el = (tag, text) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
};
const badgePath = new URL('badges/',document.currentScript.src).href;
const legacyIcon = new URL('../first-hunter.png',badgePath).href;
let data;
function stats(id, pairs) {
  $(id).replaceChildren(...pairs.map(([n, label]) => {
    const block = el('div');
    block.append(el('b', n), label);
    return block;
  }));
}
function show(hunter, month, year, archive=false) {
  const hash = new URLSearchParams({month});
  if (year) hash.set('year',year);
  if (archive) hash.set('view','prologue');
  if (hunter) hash.set('hunter', hunter.key);
  history.replaceState(null, '', '#' + hash);
  render();
}
function drawLegacy(hunter) {
  const values=hunter.prologue;
  const total=values.reduce((sum,n)=>sum+(n??0),0), active=values.filter(n=>n>0).length;
  const summary=total+' Hunt'+(total===1?'':'s')+(values.includes(null)?' Recorded':' Completed')+
      '  ◆  '+active+' Month'+(active===1?'':'s')+' Active';
  const page=$('parchment');
  page.replaceChildren();
  page.setAttribute('aria-label','The Prologue. Trials of the Hunter, January to October 2026. '+hunter.name+', First Hunter.');
  $('records').replaceChildren(...values.map((n,i)=>{
    const score=el('b',n??'—');
    score.style.left=i<5?'31.84%':'92.06%';
    score.style.top=(303+92*(i%5))/10.24+'%';
    page.append(score);
    const line=el('div',months[i]);
    line.append(el('b',n??'—'));
    return line;
  }));
  const name=el('strong',hunter.name);
  name.style.fontSize=Math.min(5,55/Math.max(1,hunter.name.length))+'cqw';
  page.append(name,el('span',summary));
  $('legacy-summary').textContent=summary;
  $('missing').hidden=!values.includes(null);
}
function renderHall(year) {
  const list=data.hunters.filter(h=>h.prologue).sort((a,b)=>a.name.localeCompare(b.name));
  $('hall').hidden=!list.length;
  $('honours').replaceChildren(...list.map(h=>{
    const b=el('button'), icon=el('img');
    icon.src=legacyIcon;
    icon.alt='';
    b.append(icon,el('span',h.name));
    b.onclick=()=>{
      show(h,0,year,true);
      $('journal').scrollIntoView();
    };
    return b;
  }));
}
function render() {
  const params = new URLSearchParams(location.hash.slice(1));
  const years = Object.keys(data.years).sort();
  const year = years.includes(params.get('year')) ? params.get('year') :
    years.filter(y => data.years[y].hunts.length).pop() || years[0];
  $('year').replaceChildren(...years.slice().reverse().map(y=>new Option(y,y)));
  $('year').value = year;
  const {hunts,stats:s} = data.years[year] || {hunts:[]};
  const hunter = data.hunters.find(h => h.key === params.get('hunter'));
  const archive=Boolean(hunter?.prologue && (params.get('view')==='prologue' || !year));
  $('year').hidden=!year;
  $('community').hidden=!year;
  $('annual').hidden=archive || !year;
  $('archive').hidden=!archive;
  $('legacy-toggle').hidden=!hunter?.prologue || !year;
  $('legacy-toggle').textContent=archive?'Return to '+year+' journal':'First Hunter  /  Open Prologue';
  $('legacy-toggle').setAttribute('aria-expanded',archive);
  $('legacy-toggle').onclick=()=>show(hunter,active,year,!archive);
  if(archive) drawLegacy(hunter);
  renderHall(year);
  const earned = new Set(hunter?.earned);
  const groups = months.map((_,i) => hunts.filter(h => h.month === i+1));
  const totals = groups.map(g => g.filter(h => earned.has(h.id)).length);
  const requested = Number(params.get('month'));
  const active = Number.isInteger(requested) && requested>0 && requested<=12 ? requested :
    Math.max(1,groups.filter(g => g.length).length);
  $('name').textContent = hunter?.name || (year?'Monthly hunts':'Find a First Hunter');
  $('year').onchange = e => show(hunter,0,e.target.value);
  $('share').hidden = !hunter;
  $('share').textContent = 'Copy link';
  $('share').onclick = async () => {
    show(hunter,active,year,archive);
    try {
      await navigator.clipboard.writeText(location.href);
      $('share').textContent = 'Copied!';
    } catch { window.prompt('Copy this link',location.href); }
  };
  const total = totals.reduce((a,b)=>a+b,0);
  if (hunter) stats('totals', [[total+'/120','Hunts'], [totals.filter(n=>n>=3).length,'Medals'],
    [totals.filter(n=>n===10).length,'Gold months'], [Math.round(total/1.2)+'%','Complete']]);
  $('totals').style.display = hunter ? 'flex' : 'none';
  $('date').textContent = year;
  $('panels').replaceChildren(...months.map((m,i) => {
    const b=el('button'), t=tier(totals[i]);
    const score=groups[i].length ? hunter ? totals[i]+' of 10' : 'Open' : 'Sealed';
    b.setAttribute('aria-label', m+' '+score+' '+t);
    if (t) {
      const img=el('img');
      img.src=badgePath+String(i*10+1).padStart(3,'0')+'-'+t.toLowerCase()+'.png';
      img.alt=t;
      b.append(img);
    } else b.append(el('span','△'));
    const tally = el('small');
    tally.className = t.toLowerCase();
    if (hunter && groups[i].length) {
      tally.append(el('b',totals[i]),el('em','◆'),totals[i]===1?'Hunt':'Hunts');
    } else tally.append(el('em','◆'),score);
    b.append(tally);
    b.onclick=()=>{ show(hunter,i+1,year); $('chapter').scrollIntoView({block:'start'}); };
    return b;
  }));
  $('months').replaceChildren(...months.map((m,i) => {
    const b = el('button',m.slice(0,3));
    b.className = groups[i].length ? '' : 'locked';
    b.setAttribute('aria-pressed', i+1 === active);
    b.append(el('small',!groups[i].length ? 'Locked' : hunter ?
      (tier(totals[i]) || totals[i]+' of 10') : '10 hunts'));
    b.onclick = () => show(hunter,i+1,year);
    return b;
  }));
  $('folio').textContent = 'Chapter ' + ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'][active-1];
  $('month').textContent = months[active-1];
  $('chapter-year').textContent = year;
  const rows = groups[active-1], n = totals[active-1], level = tier(n);
  const award=$('award');
  award.replaceChildren();
  if (hunter && rows.length) {
    award.setAttribute('aria-label',n+' of 10 completed, '+(level||'no medal yet'));
    for(let j=0;j<10;j++){
      if(j===5) award.append(el('strong',level || 'Hunts'));
      const pip=el('span',j<n?'◆':'◇');
      pip.setAttribute('aria-hidden','true');
      award.append(pip);
    }
  } else {
    award.removeAttribute('aria-label');
    award.textContent=rows.length ? 'Ten hunts' : 'Sealed';
  }
  $('hunts').replaceChildren(...rows.map(h=>{
    const entry = el('article'), img = el('img'), won = earned.has(h.id);
    const number = String((active-1)*10 + h.slot).padStart(3,'0');
    const metal = won ? (level || 'Bronze') : 'Bronze';
    if (hunter && !won) entry.className = 'unearned';
    img.src=badgePath+number+'-'+metal.toLowerCase()+'.png';
    img.alt = won ? metal+' badge' : '';
    entry.append(img, el('small','Hunt '+h.id+(hunter ? won ? ' • Earned' : ' • Locked' : '')),
      el('h3',h.name),el('p',h.description));
    return entry;
  }));
  if (!rows.length) $('hunts').replaceChildren(el('h3','Come back soon, hunter. The challenge awaits.'));
  if(s) {
    stats('stats',[[s.hunters,'Hunters'],[s.total,'Hunts'],[s.medals,'Medals'],[s.gold,'Gold months']]);
    $('top').replaceChildren(...s.top.map(h=>el('li',h.name+' • '+h.n)));
    if (!s.top.length) $('top').textContent='No approved hunts yet.';
  }
  const search = () => {
    const term = $('query').value.toLowerCase().trim();
    const results = data.hunters.filter(h=>(year || h.prologue) && h.name.toLowerCase().includes(term));
    $('results').hidden = false;
    $('results').replaceChildren(...[null,...results.slice(0,40)].map(h=>{
      const b = el('button',h ? h.name+(h.prologue?' • First Hunter':'') : 'All hunts');
      b.onclick = () => {
        $('results').hidden=true;
        $('query').value='';
        show(h,active,year);
      };
      return b;
    }));
    if (!results.length) $('results').append(el('p','No public hunters found.'));
  };
  $('query').onfocus = $('query').oninput = search;
}
document.addEventListener('click',e=>{if(!e.target.closest('.search')) $('results').hidden=true;});
document.addEventListener('keydown',e=>{if(e.key==='Escape') $('results').hidden=true;});
async function start() {
  try {
    data = window.previewData || await (await fetch('data.json',{cache:'no-store'})).json();
    if (!Object.keys(data.years).length && !data.hunters.some(h=>h.prologue)) {
      $('status').hidden = $('year').hidden = document.querySelector('nav').hidden = true;
      $('cover').hidden = false;
      return;
    }
    $('journal').hidden = $('community').hidden = false;
    $('status').hidden = !window.previewData;
    $('status').textContent = 'Preview • Fictional hunters and example progress';
    render();
    window.addEventListener('hashchange',()=>{
      if (!['#journal','#community'].includes(location.hash)) render();
    });
  } catch {
    $('status').hidden = false;
    $('status').textContent = 'Journal unavailable. Check that data.json has been published.';
  }
}
start();
