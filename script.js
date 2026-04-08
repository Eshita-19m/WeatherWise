/* particles */
(function(){
  const c=document.getElementById('pts');
  for(let i=0;i<22;i++){
    const p=document.createElement('div'); p.className='particle';
    const s=Math.random()*5+3;
    p.style.cssText=`width:${s}px;height:${s}px;left:${Math.random()*100}%;animation-duration:${Math.random()*14+10}s;animation-delay:-${Math.random()*14}s;opacity:${Math.random()*0.5+0.2};`;
    c.appendChild(p);
  }
})();

/* clock */
function tick(){
  const n=new Date();
  document.getElementById('clk').textContent=n.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
  document.getElementById('clkDay').textContent=n.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'}).toUpperCase();
}
setInterval(tick,1000); tick();

/* themes keyed by WMO code */
const T={
  clear:   {sky:'135deg,#dbeafe,#ede9fe 50%,#fce7f3',a:'#818cf8',b:'#f472b6',ico:'☀️',lbl:'Clear Sky'},
  pcloud:  {sky:'135deg,#dbeafe,#e2e8f0 50%,#ede9fe',a:'#6366f1',b:'#94a3b8',ico:'⛅',lbl:'Partly Cloudy'},
  cloudy:  {sky:'135deg,#e2e8f0,#cbd5e1 50%,#dde6f0',a:'#64748b',b:'#7c8fad',ico:'☁️',lbl:'Cloudy'},
  fog:     {sky:'135deg,#f1f5f9,#e2e8f0 50%,#f8fafc',a:'#94a3b8',b:'#64748b',ico:'🌫️',lbl:'Foggy'},
  drizzle: {sky:'135deg,#bfdbfe,#c7d2fe 50%,#dbeafe',a:'#3b82f6',b:'#6366f1',ico:'🌦️',lbl:'Drizzle'},
  rain:    {sky:'135deg,#93c5fd,#818cf8 50%,#a5b4fc',a:'#2563eb',b:'#4f46e5',ico:'🌧️',lbl:'Rainy'},
  snow:    {sky:'135deg,#e0f2fe,#f0f9ff 50%,#ecfeff',a:'#0ea5e9',b:'#67e8f9',ico:'❄️',lbl:'Snowy'},
  storm:   {sky:'135deg,#a5b4fc,#818cf8 40%,#c4b5fd',a:'#7c3aed',b:'#db2777',ico:'⛈️',lbl:'Thunderstorm'},
};

function codeTheme(c){
  if(c===0)        return 'clear';
  if(c<=2)         return 'pcloud';
  if(c===3)        return 'cloudy';
  if(c<=49)        return 'fog';
  if(c<=57)        return 'drizzle';
  if(c<=67)        return 'rain';
  if(c<=77)        return 'snow';
  if(c<=82)        return 'rain';
  if(c<=99)        return 'storm';
  return 'clear';
}

function applyTheme(key){
  const t=T[key]||T.clear;
  document.body.style.background=`linear-gradient(${t.sky})`;
  document.documentElement.style.setProperty('--accent',t.a);
  document.documentElement.style.setProperty('--accent2',t.b);
  document.documentElement.style.setProperty('--text-mid',t.a);
  document.getElementById('ico').textContent=t.ico;
  document.getElementById('cond').textContent=t.lbl;
}

/* helpers */
function err(m){ const e=document.getElementById('err'); e.textContent=m; e.classList.add('show'); setTimeout(()=>e.classList.remove('show'),4000); }
function loading(on){
  document.getElementById('spin').style.display=on?'block':'none';
  document.getElementById('empty').style.display=on?'none':'flex';
}
function setBar(id,pct){ const el=document.getElementById(id); el.style.width='0%'; requestAnimationFrame(()=>requestAnimationFrame(()=>{ el.style.width=Math.min(100,Math.max(0,pct))+'%'; })); }
function stagger(){ for(let i=0;i<6;i++){ const el=document.getElementById('s'+i); el.style.animation='none'; el.style.opacity='0'; void el.offsetWidth; el.style.animation=''; el.classList.remove('in'); setTimeout(()=>el.classList.add('in'),80+i*90); } }
function txt(id,v){ document.getElementById(id).textContent=v; }

/* render */
function render(data,name,country){
  const c=data.current;
  const uv=data.daily?.uv_index_max?.[0]??'—';
  applyTheme(codeTheme(c.weather_code));

  txt('cName',name); txt('cSub',country.toUpperCase());
  txt('temp', Math.round(c.temperature_2m)+'°');
  txt('feels',Math.round(c.apparent_temperature));
  txt('hum',  c.relative_humidity_2m);
  txt('vis',  (c.visibility/1000).toFixed(1));
  txt('uv',   uv);
  txt('wind', Math.round(c.wind_speed_10m));
  txt('press',Math.round(c.surface_pressure));
  txt('upd',  'Updated '+new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}));

  setBar('pf',((c.apparent_temperature+20)/60)*100);
  setBar('ph',c.relative_humidity_2m);
  setBar('pv',Math.min((c.visibility/1000)/20*100,100));
  setBar('pu',(parseFloat(uv)||0)/12*100);
  setBar('pw',Math.min(c.wind_speed_10m,120)/120*100);
  setBar('pp',((c.surface_pressure-950)/80)*100);

  document.getElementById('spin').style.display='none';
  document.getElementById('empty').style.display='none';
  const wp=document.getElementById('wx');
  wp.classList.add('show');
  stagger();
}

/* fetch */
async function fetchWx(lat,lon,name,country){
  loading(true);
  document.getElementById('wx').classList.remove('show');
  try {
    const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,surface_pressure,visibility&daily=uv_index_max&timezone=auto&forecast_days=1`);
    if(!r.ok) throw new Error('API error '+r.status);
    const d=await r.json();
    render(d,name,country);
  } catch(e){
    loading(false);
    document.getElementById('empty').style.display='flex';
    err('Could not load weather data. Try again.');
    console.error(e);
  }
}

/* search */
async function go(){
  const v=document.getElementById('inp').value.trim();
  if(!v){ err('Please enter a city name.'); return; }
  loading(true);
  try {
    const r=await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(v)}&count=1&language=en&format=json`);
    const d=await r.json();
    if(!d.results?.length){ loading(false); document.getElementById('empty').style.display='flex'; err('City not found — try another name.'); return; }
    const x=d.results[0];
    fetchWx(x.latitude,x.longitude,x.name,x.country);
  } catch(e){ loading(false); err('Network error. Check your connection.'); }
}

/* geo */
function geo(){
  if(!navigator.geolocation){ err('Geolocation not available.'); return; }
  loading(true);
  navigator.geolocation.getCurrentPosition(
    p=>fetchWx(p.coords.latitude,p.coords.longitude,'My Location','Current Position'),
    ()=>{ loading(false); err('Location access denied.'); }
  );
}