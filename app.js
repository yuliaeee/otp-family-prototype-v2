'use strict';
const device=document.getElementById('device');
const pin=document.getElementById('pinned');
const pages=[...device.querySelectorAll('.view')];
const names=new Set(pages.map(el=>el.id));
const compare=new URLSearchParams(location.search).has('compare');
if(compare)document.documentElement.classList.add('compare');
let current=null,footer=null,footerParent=null;
const cleanText=node=>node.textContent.replace(/\s+/g,' ').trim();
function findByName(page,name){return [...page.querySelectorAll('[data-name]')].find(x=>x.dataset.name===name)}
function wire(page,text,to,closestName){
  const cell=[...page.querySelectorAll('p')].find(x=>cleanText(x)===text);
  if(!cell)return;
  let target=closestName?cell.closest('[data-name="'+closestName+'"]'):null;
  if(!target)target=cell.closest('a')||cell.closest('[data-name="Button / Primary"]')||cell.closest('[data-name="Button / SecondaryFill"]')||cell.parentElement;
  target.dataset.route=to;target.setAttribute('role','button');target.tabIndex=0;
  if(target.tagName==='A')target.href='#'+to;
}
function wireAction(page,text,action,name){
 const cell=[...page.querySelectorAll('p')].find(x=>cleanText(x)===text);if(!cell)return;
 const target=(name&&cell.closest('[data-name="'+name+'"]'))||cell.closest('a')||cell.parentElement;
 delete target.dataset.route;target.removeAttribute('href');target.dataset.action=action;target.tabIndex=0;target.setAttribute('role','button');
}
for(const p of pages){
 switch(p.id){
  case 'wallet':wire(p,'Договорённости и полномочия','permissions','Button / SecondaryFill');break;
  case 'permissions':wire(p,'Хорошо','wallet','Button / Primary');break;
  case 'request':wire(p,'Предложить изменить взнос','wallet','Button / SecondaryFill');break;
  case 'funded':wire(p,'Предстоящие платежи','family','Button / Primary');break;
  case 'risk':wire(p,'Посмотреть новый прогноз','new-forecast','Button / Primary');wire(p,'Что изменилось','risk-details','StatusBlock');wire(p,'Как избежать нехватки денег','risk-info','ListItem');break;
  case 'risk-details':wire(p,'Как избежать нехватки денег','risk-info','ListItem');break;
  case 'risk-info':wire(p,'Хорошо','risk-details','Button / Primary');break;
  case 'new-forecast':case 'approve-schedule':case 'schedule-agreed':
    wireAction(p,'Что изменится','changes','ListItem');break;
 }
 // Figma's duplicated press-overlay layers must not steal pointer events.
 for(const node of p.querySelectorAll('[data-route]')){
  if(!node.hasAttribute('aria-label'))node.setAttribute('aria-label',cleanText(node)|| (node.dataset.name==='.LeftActionIOS'?'Назад':'Перейти'));
 }
}
const state={wallet:false,schedule:false,plan:false};
function resize(){
 const s=compare?1:Math.min(innerWidth/393,1);
 device.style.zoom=s;
 const height=compare?Number(current?.dataset.height||852):Math.min(innerHeight/s,852);
 device.style.height=height+'px';device.style.setProperty('--live-height',height+'px');
 if(current){
  let base=Number(current.dataset.height);
  if(!compare&&current.id==='home')base=1820;
  if(!compare&&['permissions','risk-info'].includes(current.id))base=height;
  if(!compare&&footer){
   // Reserve enough content space to let every card scroll clear of a fixed action panel.
   const root=current.firstElementChild, panelH=footer.offsetHeight;
   const body=[...root.children].find(n=>n.dataset.name==='PageContent / Серая подложка'||n.dataset.name==='Подтверждение / Auto Layout'||n.dataset.name==='Body'||n.dataset.name==='Frame 2147242506');
   if(body&&body.children.length){const used=Math.max(...[...body.children].map(c=>c.offsetTop+c.offsetHeight));base=Math.max(base,body.offsetTop+used+panelH+16);}
   base=Math.max(base,height);
  }
  current.style.setProperty('--design-height',base+'px');
 }
}
function go(id,{replace=false}={}){
 if(!names.has(id))id='home';
 if(location.hash!=='#'+id){history[replace?'replaceState':'pushState']({},'',location.pathname+location.search+'#'+id);}
 show(id);
}
function show(id){
 if(!names.has(id))id='home';
 if(current?.id===id){resize();return;}
 if(footer&&footerParent){footerParent.appendChild(footer);footer=null;footerParent=null;}
 if(current)current.hidden=true;
 current=document.getElementById(id);current.hidden=false;
 const root=current.firstElementChild;
 if(!compare&&!['permissions','risk-info'].includes(id)){
  footer=[...root.children].find(x=>['ActionPanelVertical','BottomBar'].includes(x.dataset.name));
  if(footer){footerParent=root;pin.appendChild(footer);}
 }
 if(!compare&&['permissions','risk-info'].includes(id)){
   // The reference sheets use a full-canvas overlay; anchor them to the live viewport.
   const overlay=root.lastElementChild;overlay.classList.add('native-sheet');
 }
 resize();current.scrollTop=0;document.title='ОТП · '+current.getAttribute('aria-label').replace(/ · V2$/,'');
}
function routeClick(el){
 const to=el.dataset.route;
 if(to){if(to==='funded')state.wallet=true;if(to==='schedule-agreed')state.schedule=true;if(to==='plan-agreed')state.plan=true;go(to);}
 else if(el.dataset.action==='changes')showChangeSheet();
}
function showChangeSheet(){
 const panel=document.createElement('div');panel.className='explanation-overlay';panel.innerHTML='<div class="explanation-sheet"><div class="sheet-handle"></div><h2>Что изменится</h2><p>5 000 ₽ до 26 декабря, оставшиеся 20 000 ₽ — 28 декабря.</p><p>Общий взнос не увеличится. При выполнении нового графика денег хватит на все запланированные расходы.</p><button>Хорошо</button></div>';
 panel.querySelector('button').onclick=()=>panel.remove();panel.onclick=e=>{if(e.target===panel)panel.remove()};device.appendChild(panel);
}
device.addEventListener('click',e=>{const el=e.target.closest('[data-route],[data-action]');if(!el)return;e.preventDefault();routeClick(el)});
device.addEventListener('keydown',e=>{const el=e.target.closest('[data-route],[data-action]');if(el&&(e.key==='Enter'||e.key===' ')){e.preventDefault();routeClick(el)}});
addEventListener('popstate',()=>show(location.hash.slice(1)||'home'));
addEventListener('hashchange',()=>show(location.hash.slice(1)||'home'));
addEventListener('resize',resize);
show(location.hash.slice(1)||'home');
