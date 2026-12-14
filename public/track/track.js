// Supabase project that holds the tracking records. The anon key is public by design (find it in Supabase > Project Settings > API).
const SUPABASE_URL = 'https://niaokmlutcgnodwjboow.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5pYW9rbWx1dGNnbm9kd2pib293Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxMjE0ODUsImV4cCI6MjExMTY5NzQ4NX0.j4bKCY2Ix7MsLrjPOPGqOrou-zv-vWMormR2RzV_l9w';

const m = document.getElementById('m');
const id = location.pathname.replace(/\/+$/, '').split('/').pop();
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt = d => new Date(d).toLocaleString('en-IN', {day:'2-digit', month:'short', hour:'numeric', minute:'2-digit'});
const DEMO = {shop:'Fresh Fold Laundry', order_no:'ORD-00104', status_label:'Processing', stage_index:1, stages:['Received','Processing','Ready to Dispatch','Delivered'],
  due_date:new Date(Date.now()+2*864e5).toISOString().slice(0,10), delay_note:null, courier_url:null,
  items:[{name:'Blazer',qty:1,unit:'pcs'},{name:'Shirt / T Shirt',qty:3,unit:'pcs'},{name:'Wash & Fold',qty:4,unit:'kg'}],
  events:[{label:'Received',at:new Date(Date.now()-864e5).toISOString()},{label:'Processing',at:new Date(Date.now()-3*36e5).toISOString()}]};

function missing(msg) { m.innerHTML = '<div class="c"><div style="font-size:42px">🧺</div><h1>Order not found</h1><p class="mut">' + msg + '</p></div>'; }

function show(o, demo) {
  const st = Array.isArray(o.stages) ? o.stages : [];
  const steps = st.length ? '<div class="step">' + st.map((l, k) => '<div class="' + (k < o.stage_index ? 'dn' : k === o.stage_index ? 'nw' : '') + '"><span>' + (k < o.stage_index ? '✓' : k + 1) + '</span>' + esc(l) + '</div>').join('') + '</div>' : '';
  const link = /^https?:\/\//i.test(o.courier_url || '') ? '<a class="btn" href="' + esc(o.courier_url) + '" rel="noopener">Track courier</a>' : '';
  document.title = o.order_no + ' · ' + o.shop;
  m.innerHTML = (demo ? '<div class="demo">This is a demo. Real links show your own order.</div>' : '') +
    '<div class="hero"><small>' + esc(o.shop) + '</small><h1>' + esc(o.order_no) + '</h1><span class="badge">' + esc(o.status_label) + '</span>' +
    (o.due_date ? '<small style="margin-top:12px">Expected ' + esc(new Date(o.due_date).toLocaleDateString('en-IN', {day:'2-digit', month:'short'})) + '</small>' : '') + '</div>' +
    (o.delay_note ? '<div class="note">' + esc(o.delay_note) + '</div>' : '') + link +
    (steps ? '<div class="card"><h2>Progress</h2>' + steps + '</div>' : '') +
    '<div class="card"><h2>Items</h2>' + (o.items || []).map(i => '<div class="row"><span>' + esc(i.name) + '</span><b>' + esc(i.qty) + (i.unit ? ' ' + esc(i.unit) : '') + '</b></div>').join('') + '</div>' +
    '<div class="card"><h2>Updates</h2>' + (o.events || []).slice().reverse().map(e => '<div class="row"><span>' + esc(e.label) + '</span><span class="mut">' + esc(fmt(e.at)) + '</span></div>').join('') + '</div>' +
    '<p class="mut" style="text-align:center">Powered by Laundry OMS · Stellar Forge</p>';
}

async function load() {
  if (id === 'demo') return show(DEMO, true);
  if (!/^[a-f0-9]{32}$/.test(id)) return missing('This link looks incomplete. Please open it again from the message you received.');
  try {
    const r = await fetch(SUPABASE_URL + '/rest/v1/rpc/laundry_track', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + SUPABASE_ANON_KEY},
      body: JSON.stringify({p_token: id})
    });
    if (!r.ok) throw new Error(r.status);
    const o = await r.json();
    o ? show(o, false) : missing('It may already be delivered, or the link may be wrong. Please ask the shop.');
  } catch (e) {
    if (!m.querySelector('.hero')) missing('We couldn’t load this right now. Please try again in a moment.');
  }
}
load();
if (id !== 'demo') { setInterval(load, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); }); }
