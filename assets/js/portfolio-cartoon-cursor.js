(()=>{
  'use strict';
  const fine=window.matchMedia('(hover:hover) and (pointer:fine)');
  if(!fine.matches)return;
  const script=document.currentScript;
  const folder=new URL('../cursors/',script.src);
  const sources={
    default:new URL('hand-default-hd.webp',folder).href,
    hover:new URL('hand-hover-hd.webp',folder).href,
    pressed:new URL('hand-pressed-hd.webp',folder).href
  };
  // Ranges, selects, checkboxes and radios are actionable controls, not text editors.
  const targets='a[href],button,summary,select,input:not([type="hidden"]),[role="button"],[role="tab"],[role="switch"],[role="slider"],[role="combobox"],.hero-chip';
  const editable='textarea,[contenteditable=""],[contenteditable="true"],[contenteditable="plaintext-only"],input:not([type]),input[type="text"],input[type="search"],input[type="email"],input[type="url"],input[type="tel"],input[type="password"],input[type="number"]';
  let active=false,pressed=false,last=null,shown=false,current='';
  let box=null,picture=null;
  const geometry={default:{size:56,x:22,y:5},hover:{size:60,x:30,y:12},pressed:{size:56,x:24,y:11}};
  function hide(){if(box){shown=false;box.classList.remove('is-visible')}}
  function update(x,y,target,frameState){
    if(!active||!fine.matches||document.hidden||document.documentElement.classList.contains('is-grabbing-portfolio')){hide();return}
    if(!Number.isFinite(x)||!Number.isFinite(y)){hide();return}
    last={x,y};
    const node=target instanceof Element?target:document.elementFromPoint(x,y);
    // Preserve a native I-beam only where text can actually be edited.
    if(frameState?.editable||(!frameState&&node?.closest(editable))){hide();return}
    const interactive=frameState?Boolean(frameState.interactive):Boolean(node?.closest(targets));
    const state=interactive?(pressed?'pressed':'hover'):'default';
    const g=geometry[state];
    if(current!==state){current=state;picture.src=sources[state];box.style.width=box.style.height=g.size+'px'}
    box.style.transform=`translate3d(${Math.round(x-g.x)}px,${Math.round(y-g.y)}px,0)`;
    if(!shown){shown=true;box.classList.add('is-visible')}
  }
  function refresh(){if(last)update(last.x,last.y,document.elementFromPoint(last.x,last.y))}
  async function init(){
    try{
      await Promise.all(Object.values(sources).map(src=>new Promise((resolve,reject)=>{const img=new Image();img.onload=resolve;img.onerror=reject;img.src=src;if(img.complete&&img.naturalWidth)resolve()})));
      if(!fine.matches)return;
      box=document.createElement('div');box.className='portfolio-virtual-cursor';box.setAttribute('aria-hidden','true');
      picture=document.createElement('img');picture.alt='';picture.draggable=false;picture.decoding='async';picture.src=sources.default;
      box.appendChild(picture);document.body.appendChild(box);current='default';
      document.documentElement.classList.add('portfolio-custom-pointer');active=true;
      document.querySelectorAll('.lab-mount iframe').forEach(frame=>frame.contentWindow?.postMessage({portfolioFrameCursorAck:'v1',enabled:true},'*'));
    }catch(err){console.warn('Cartoon pointer assets unavailable; native pointer retained.',err)}
  }
  // Sandbox srcdoc iframes cannot propagate pointer events to this document.
  // Accept coordinates only from registered lab iframe windows and map them to the parent viewport.
  window.addEventListener('message',event=>{
    const d=event.data;
    if(!d||d.portfolioFrameCursor!=='v1')return;
    const frame=[...document.querySelectorAll('.lab-mount iframe')].find(f=>f.contentWindow===event.source);
    if(!frame)return;
    if(d.kind==='ready'){
      frame.contentWindow?.postMessage({portfolioFrameCursorAck:'v1',enabled:active&&fine.matches},'*');
      return;
    }
    if(!active||!fine.matches)return;
    if(d.kind==='leave'||d.kind==='cancel'){pressed=false;hide();return}
    if(!['move','over','down','up'].includes(d.kind)||!Number.isFinite(d.x)||!Number.isFinite(d.y))return;
    const rect=frame.getBoundingClientRect();
    if(rect.width<=0||rect.height<=0)return;
    const x=rect.left+d.x*rect.width/Math.max(1,frame.clientWidth);
    const y=rect.top+d.y*rect.height/Math.max(1,frame.clientHeight);
    if(d.kind==='down')pressed=true;
    if(d.kind==='up')pressed=false;
    update(x,y,frame,{editable:d.editable===true,interactive:d.interactive===true});
  });
  document.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')update(e.clientX,e.clientY,e.target)},true);
  document.addEventListener('pointerover',e=>{if(e.pointerType==='mouse')update(e.clientX,e.clientY,e.target)},true);
  document.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0){pressed=true;update(e.clientX,e.clientY,e.target)}},true);
  document.addEventListener('pointerup',e=>{if(e.pointerType==='mouse'){pressed=false;queueMicrotask(refresh)}},true);
  document.addEventListener('pointercancel',()=>{pressed=false;queueMicrotask(refresh)},true);
  document.addEventListener('pointerleave',e=>{if(e.target===document.documentElement)hide()},true);
  document.addEventListener('mouseout',e=>{if(e.relatedTarget===null)hide()},true);
  window.addEventListener('blur',hide);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)hide()});
  window.addEventListener('pagehide',hide);
  fine.addEventListener?.('change',()=>{if(!fine.matches){document.documentElement.classList.remove('portfolio-custom-pointer');active=false;hide()}else if(box){document.documentElement.classList.add('portfolio-custom-pointer');active=true}});
  init();
})();
