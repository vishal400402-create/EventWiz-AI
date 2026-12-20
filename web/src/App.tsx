import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, CalendarCheck, CheckCircle2, ChevronRight, CircleAlert, ClipboardList, LayoutDashboard, Mail, MessageCircle, Send, Settings, Sparkles, Users, X, Package, Plus, Trash2, Upload, Pencil, Eye, EyeOff, LogOut } from 'lucide-react';
import { api, login, signup } from './api';
import Marketplace from './Marketplace';

type Event = {id:string;name:string;type:string;venue:string;start_at:string;timezone:string;archived:boolean}; type Guest={id:string;name:string;phone:string;rsvp:string;consent:boolean;suppressed:boolean;event_id:string};


const nav: [string, typeof LayoutDashboard][] = [
  ['Overview', LayoutDashboard],
  ['Events', CalendarDays],
  ['Guests', Users],
  ['Services', Package],
  ['Bookings', CalendarCheck],
  ['Campaigns', Send],
  ['AI Studio', Sparkles],
  ['Inbox', MessageCircle],
  ['Templates', Mail],
  ['Settings', Settings],
];

const humanDate=(v:string,tz?:string)=>new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:tz||'Asia/Kolkata'}).format(new Date(v));

export default function App(){
 const [me,setMe]=useState<{name:string}|null>(null),[page,setPage]=useState('Overview'),[events,setEvents]=useState<Event[]>([]),[guests,setGuests]=useState<Guest[]>([]),[messages,setMessages]=useState<any[]>([]),[mode,setMode]=useState<any>(null),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 const [bookings, setBookings] = useState<any[]>([]);
 const load = async () => {
  try {
    const [e, g, m, mo, b] = await Promise.all([
      api<{ items: Event[] }>('/api/events'),
      api<{ items: Guest[] }>('/api/guests'),
      api<{ items: any[] }>('/api/messages'),
      api('/api/mode'),
      api<{ items: any[] }>('/api/bookings')
    ]);

    setEvents(e.items);
    setGuests(g.items);
    setMessages(m.items);
    setMode(mo);
    setBookings(b.items);
  } catch {
    setMe(null);
  }
};
 useEffect(()=>{api<{user:{name:string}}>('/api/auth/me').then(r=>{setMe(r.user);load()}).catch(()=>setMe(null))},[]);
 const toast=(text:string)=>{setNotice(text);setTimeout(()=>setNotice(''),3500)};
 const logout=async()=>{try{await api('/api/auth/logout',{method:'POST'});localStorage.removeItem('ew_csrf');setMe(null);setPage('Overview');}catch(err){toast(err instanceof Error?err.message:'Could not sign out.')}};
 if (window.location.pathname === '/marketplace') {
  return <Marketplace />;
}
 if(!me)return <Login onLogin={async(e,p)=>{setBusy(true);try{const r=await login(e,p);setMe(r.user);await load()}catch(err){toast(err instanceof Error?err.message:'Sign in failed')}finally{setBusy(false)}}} onSignup={async(n,e,p)=>{setBusy(true);try{const r=await signup(n,e,p);setMe(r.user);await load()}catch(err){toast(err instanceof Error?err.message:'Sign up failed')}finally{setBusy(false)}}} busy={busy} notice={notice}/>;
 return <div className="shell"><aside><div className="brand"><span className="brandmark">✦</span><span>EventWiz <b>AI</b></span></div><div className="workspace"><span className="avatar">AS</span><div><b>{me.name}</b><small>Organizer workspace</small></div></div><nav>{nav.map(([name,Icon])=><button key={name} className={page===name?'active':''} onClick={()=>setPage(name as string)}><Icon size={18}/>{name}</button>)}</nav><button className="logout-button" onClick={logout}><LogOut size={17}/><span>Sign out</span></button><div className="safety"><CheckCircle2 size={18}/><span><b>Consent-first</b><small>Every send is checked</small></span></div></aside><main><header><div><p className="eyebrow">EVENT OPERATIONS</p><h1>{page}</h1></div><div className="header-actions"><span className={'mode '+(mode?.mode==='live'?'live':'demo')}>{mode?.mode==='live'?'LIVE MODE':'DEMO MODE'}</span><button className="primary" onClick={()=>setPage('Events')}><CalendarDays size={17}/> New event</button></div></header>{mode?.mode==='demo'&&<div className="demo-banner"><CircleAlert size={18}/><span><b>Demo mode:</b> delivery updates and AI fallback copy are simulated. No WhatsApp message will be sent.</span></div>}
 {page==='Overview'&&<Overview events={events} guests={guests} messages={messages} go={setPage}/>} {page==='Events'&&<EventsPage events={events} refresh={load} toast={toast}/>} {page==='Guests'&&<GuestsPage events={events} guests={guests} refresh={load} toast={toast}/>} {page==='Services'&&<ServicesPage toast={toast}/>} {page === 'Bookings' && (
  <BookingsPage bookings={bookings} refresh={load} toast={toast} />
)} {page==='Campaigns'&&<Campaigns events={events} toast={toast}/>} {page==='AI Studio'&&<Studio events={events} toast={toast}/>} {page==='Inbox'&&<Inbox messages={messages}/>} {page==='Templates'&&<Templates toast={toast}/>} {page==='Settings'&&<SettingsPage toast={toast}/>}
 </main>{notice&&<div className="toast"><CheckCircle2 size={18}/>{notice}</div>}</div>
}


function BookingsPage({
  bookings,
  refresh,
  toast,
}: {
  bookings: any[];
  refresh: () => Promise<void>;
  toast: (message: string) => void;
}) {
  const updateStatus = async (id: string, status: 'Confirmed' | 'Rejected') => {
    try {
      await api(`/api/bookings/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await refresh();
      toast(`Booking ${status.toLowerCase()}.`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not update booking.');
    }
  };

  return (
    <section className="panel table-wrap">
      <div className="panelhead">
        <h3>Customer booking requests</h3>
        <span>{bookings.length} bookings</span>
      </div>

      <table>
        <thead>
          <tr>
            <th>Customer</th>
            <th>Service</th>
            <th>Event date</th>
            <th>Guests</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {bookings.map((b) => (
            <tr key={b.id}>
              <td>
                <b>{b.customerName}</b>
                <small>{b.phone}</small>
                <small>{b.reference}</small>
              </td>
              <td>{b.serviceName}</td>
              <td>{b.preferredDate}</td>
              <td>{b.guestCount}</td>
              <td><span className="pill">{b.status}</span></td>
              <td>
                <button
                  className="primary"
                  disabled={b.status === 'Confirmed'}
                  onClick={() => updateStatus(b.id, 'Confirmed')}
                >
                  Confirm
                </button>
                {' '}
                <button
                  className="link"
                  disabled={b.status === 'Rejected'}
                  onClick={() => updateStatus(b.id, 'Rejected')}
                >
                  Reject
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {bookings.length === 0 && (
        <Empty text="No bookings yet. Customer requests will appear here." />
      )}
    </section>
  );
}


function Login({onLogin,onSignup,busy,notice}:{onLogin:(e:string,p:string)=>void;onSignup:(n:string,e:string,p:string)=>void;busy:boolean;notice:string}){const [email,setEmail]=useState('demo@eventwiz.local'),[password,setPassword]=useState('DemoPass123!'),[name,setName]=useState(''),[register,setRegister]=useState(false);return <div className="login"><div className="login-card"><div className="brand"><span className="brandmark">✦</span>EventWiz <b>AI</b></div><h1>{register?'Create your account':'Welcome back'}</h1><p>{register?'Use a 12+ character password with upper/lowercase letters, a number, and a symbol.':'Sign in to coordinate memorable events.'}</p>{register&&<label>Name<input value={name} onChange={e=>setName(e.target.value)} /></label>}<label>Email<input value={email} onChange={e=>setEmail(e.target.value)} /></label><label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} /></label>{notice&&<p className="error">{notice}</p>}<button className="primary wide" disabled={busy} onClick={()=>register?onSignup(name,email,password):onLogin(email,password)}>{busy?(register?'Creating…':'Signing in…'):(register?'Create account':'Sign in')}</button><button className="link wide" disabled={busy} onClick={()=>setRegister(!register)}>{register?'Already have an account? Sign in':'New here? Create an account'}</button>{!register&&<small>Demo account is prefilled. Demo sends are always simulated.</small>}</div></div>}
function Overview({events,guests,messages,go}:{events:Event[];guests:Guest[];messages:any[];go:(x:string)=>void}) {
  const consented=guests.filter(x=>x.consent&&!x.suppressed).length;
  const upcoming=events.filter(x=>!x.archived).slice(0,4);
  return <>
    <section className="hero"><div><p className="eyebrow">GOOD AFTERNOON</p><h2>Make every guest feel expected.</h2><p>Organize events, keep consent in view, and send thoughtful updates with confidence.</p><button className="primary" onClick={()=>go('AI Studio')}><Sparkles size={17}/> Create a message</button></div><div className="hero-orb">✦</div></section>
    <section className="cards"><Metric icon={<CalendarDays/>} value={events.filter(x=>!x.archived).length} label="Active events"/><Metric icon={<Users/>} value={guests.length} label="Guests"/><Metric icon={<CheckCircle2/>} value={consented} label="Eligible contacts"/><Metric icon={<MessageCircle/>} value={messages.length} label="Message records"/></section>
    <section className="two-col">
      <Panel title="Upcoming events" action="Manage events" onAction={()=>go('Events')}>{upcoming.length?upcoming.map(e=><div className="row" key={e.id}><span className="cal"><b>{new Date(e.start_at).getDate()}</b>{new Intl.DateTimeFormat('en',{month:'short'}).format(new Date(e.start_at))}</span><div><b>{e.name}</b><small>{e.type} · {e.venue||'Venue TBD'}</small></div><ChevronRight/></div>):<Empty text="No active events yet. Create your first event to get started."/>}</Panel>
      <Panel title="Consent & delivery" action="View guests" onAction={()=>go('Guests')}><div className="status-list"><p><span>Recorded consent</span><b>{consented} guests</b></p><p><span>Consent needed</span><b>{guests.filter(x=>!x.consent).length} guests</b></p><p><span>Suppressed contacts</span><b>{guests.filter(x=>x.suppressed).length} guests</b></p><p><span>Recent simulated deliveries</span><b>{messages.filter(x=>x.simulated).length}</b></p></div></Panel>
    </section>
  </>;
}
function Metric({icon,value,label}:{icon:any;value:number;label:string}){return <div className="metric"><span>{icon}</span><b>{value}</b><small>{label}</small></div>}; function Panel({title,action,onAction,children}:{title:string;action:string;onAction:()=>void;children:any}){return <section className="panel"><div className="panelhead"><h3>{title}</h3><button className="link" onClick={onAction}>{action}</button></div>{children}</section>}; function Empty({text}:{text:string}){return <div className="empty">{text}</div>}
function EventsPage({events,refresh,toast}:{events:Event[];refresh:()=>Promise<void>;toast:(x:string)=>void}) {
  const localDateTime = (hours:number) => {
    const value = new Date(Date.now() + hours * 3600000);
    value.setMinutes(value.getMinutes() - value.getTimezoneOffset());
    return value.toISOString().slice(0,16);
  };
  const [open,setOpen] = useState(false);
  const [name,setName] = useState('');
  const [type,setType] = useState('Wedding');
  const [description,setDescription] = useState('');
  const [venue,setVenue] = useState('');
  const [mapUrl,setMapUrl] = useState('');
  const [start,setStart] = useState(localDateTime(24));
  const [end,setEnd] = useState(localDateTime(27));
  const [registrationUrl,setRegistrationUrl] = useState('');
  const [dressCode,setDressCode] = useState('');
  const [parking,setParking] = useState('');
  const [organizerContact,setOrganizerContact] = useState('');
  const [saving,setSaving] = useState(false);
  const create = async () => {
    if (name.trim().length < 2) { toast('Enter an event name with at least 2 characters.'); return; }
    if (!venue.trim()) { toast('Please enter the event venue.'); return; }
    if (!start || !end || new Date(end) <= new Date(start)) { toast('Event end time must be after start time.'); return; }
    setSaving(true);
    try {
      await api('/api/events',{method:'POST',body:JSON.stringify({
        name:name.trim(),type,description:description.trim(),venue:venue.trim(),map_url:mapUrl.trim(),
        start_at:new Date(start).toISOString(),end_at:new Date(end).toISOString(),timezone:'Asia/Kolkata',
        registration_url:registrationUrl.trim(),dress_code:dressCode.trim(),parking:parking.trim(),
        organizer_contact:organizerContact.trim()
      })});
      setOpen(false);
      await refresh();
      toast('Event created successfully.');
      setName(''); setDescription(''); setVenue(''); setMapUrl(''); setRegistrationUrl('');
      setDressCode(''); setParking(''); setOrganizerContact('');
    } catch (e) { toast(e instanceof Error ? e.message : 'Could not create event.'); }
    finally { setSaving(false); }
  };
  return <>
    <section className="page-top"><div><h2>Your events</h2><p>Manage event details, venue information and guest registration.</p></div><button className="primary" onClick={()=>setOpen(true)}>+ New event</button></section>
    <section className="list panel">
      {events.map(e=><div className="event-card" key={e.id}><span className="event-icon"><CalendarDays/></span><div><b>{e.name}</b><p>{e.type} · {humanDate(e.start_at,e.timezone)} · {e.venue||'Venue TBD'}</p></div>{e.archived?<span className="pill">Archived</span>:<button className="link" onClick={async()=>{try{await api(`/api/events/${e.id}/archive`,{method:'POST'});await refresh();toast('Event archived.')}catch(err){toast(err instanceof Error?err.message:'Could not archive event.')}}}>Archive</button>}</div>)}
      {!events.length&&<Empty text="No events yet. Create your first event."/>}
    </section>
    {open&&<Modal title="Create a new event" close={()=>setOpen(false)}>
      <label>Event name *<input autoFocus value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Rahul & Priya Wedding"/></label>
      <label>Event type *<select value={type} onChange={e=>setType(e.target.value)}>{['Wedding','Birthday','Engagement','Anniversary','College','Seminar','Conference','Corporate','Other'].map(x=><option key={x} value={x}>{x}</option>)}</select></label>
      <label>Description<textarea rows={3} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Share useful details about the event."/></label>
      <label>Venue *<input value={venue} onChange={e=>setVenue(e.target.value)} placeholder="Venue name and address"/></label>
      <label>Google Maps link<input type="url" value={mapUrl} onChange={e=>setMapUrl(e.target.value)} placeholder="https://maps.google.com/..."/></label>
      <label>Starts at *<input type="datetime-local" value={start} onChange={e=>setStart(e.target.value)}/></label>
      <label>Ends at *<input type="datetime-local" value={end} onChange={e=>setEnd(e.target.value)}/></label>
      <label>Registration / RSVP link<input type="url" value={registrationUrl} onChange={e=>setRegistrationUrl(e.target.value)} placeholder="https://..."/></label>
      <label>Dress code<input value={dressCode} onChange={e=>setDressCode(e.target.value)} placeholder="e.g. Traditional attire"/></label>
      <label>Parking information<textarea rows={2} value={parking} onChange={e=>setParking(e.target.value)} placeholder="Parking availability and instructions"/></label>
      <label>Organizer contact<input value={organizerContact} onChange={e=>setOrganizerContact(e.target.value)} placeholder="Phone or email"/></label>
      <button className="primary wide" disabled={saving} onClick={create}>{saving?'Creating event…':'Create event'}</button>
    </Modal>}
  </>;
}
function parseGuestCsv(input:string) {
  const rows:string[][]=[];
  let row:string[]=[],cell='',quoted=false;
  for(let i=0;i<input.length;i++){
    const ch=input[i];
    if(ch==='"'&&quoted&&input[i+1]==='"'){cell+='"';i++;}
    else if(ch==='"') quoted=!quoted;
    else if(ch===','&&!quoted){row.push(cell.trim());cell='';}
    else if((ch==='\n'||ch==='\r')&&!quoted){if(ch==='\r'&&input[i+1]==='\n')i++;row.push(cell.trim());if(row.some(Boolean))rows.push(row);row=[];cell='';}
    else cell+=ch;
  }
  row.push(cell.trim());if(row.some(Boolean))rows.push(row);
  if(rows.length<2) throw new Error('CSV must include a header and at least one guest.');
  const headers=rows[0].map(x=>x.toLowerCase().replace(/^\uFEFF/,''));
  const nameIndex=headers.indexOf('name'),phoneIndex=headers.indexOf('phone');
  if(nameIndex<0||phoneIndex<0) throw new Error('CSV needs name and phone columns.');
  return rows.slice(1).map(values=>{
    const get=(key:string)=>values[headers.indexOf(key)]||'';
    const consent=['true','yes','1'].includes(get('consent').toLowerCase());
    return {name:values[nameIndex]||'',phone:values[phoneIndex]||'',email:get('email'),rsvp:get('rsvp')||'Pending',consent,consent_source:consent?get('consent_source'):''};
  }).filter(x=>x.name||x.phone);
}
function GuestsPage({events,guests,refresh,toast}:{events:Event[];guests:Guest[];refresh:()=>Promise<void>;toast:(x:string)=>void}) {
  const [open,setOpen]=useState(false),[eventId,setEventId]=useState(events[0]?.id||''),[name,setName]=useState(''),[phone,setPhone]=useState(''),[consent,setConsent]=useState(false),[source,setSource]=useState(''),[search,setSearch]=useState(''),[filterEvent,setFilterEvent]=useState('all'),[importing,setImporting]=useState(false);
  const [rows,setRows]=useState<Guest[]>(guests),[total,setTotal]=useState(guests.length),[page,setPage]=useState(1),[loading,setLoading]=useState(false);
  const pageSize=25;
  const loadPage=async()=>{
    setLoading(true);
    try{
      const params=new URLSearchParams({page:String(page)});
      if(search.trim())params.set('q',search.trim());
      if(filterEvent!=='all')params.set('eventId',filterEvent);
      const result=await api<{items:Guest[];total:number}>(`/api/guests?${params.toString()}`);
      setRows(result.items||[]);setTotal(result.total||0);
    }catch(e){toast(e instanceof Error?e.message:'Could not load guests.');}
    finally{setLoading(false);}
  };
  useEffect(()=>{void loadPage();},[page,search,filterEvent]);
  const add=async()=>{
    if(!eventId){toast('Create an event before adding guests.');return;}
    if(name.trim().length<1||!/^\+[1-9]\d{7,14}$/.test(phone.trim())){toast('Enter a guest name and phone in international format, e.g. +919876543210.');return;}
    if(consent&&source.trim().length<2){toast('Add where or how the guest gave consent.');return;}
    try{await api('/api/guests',{method:'POST',body:JSON.stringify({event_id:eventId,name:name.trim(),phone:phone.trim(),email:'',rsvp:'Pending',consent,consent_source:source.trim()})});setOpen(false);setName('');setPhone('');setConsent(false);setSource('');setPage(1);await refresh();await loadPage();toast('Guest saved. Consent status is recorded.');}
    catch(e){toast(e instanceof Error?e.message:'Could not save guest');}
  };
  const importFile=async(file?:File)=>{
    if(!file)return;
    if(!eventId){toast('Select an event before importing guests.');return;}
    setImporting(true);
    try{
      const imported=parseGuestCsv(await file.text());
      if(imported.length>500)throw new Error('Import is limited to 500 guests per file.');
      const result=await api<{added:number;skipped:number}>('/api/guests/import',{method:'POST',body:JSON.stringify({event_id:eventId,rows:imported})});
      setPage(1);await refresh();await loadPage();toast(`Imported ${result.added} guests; skipped ${result.skipped} duplicates.`);
    }catch(e){toast(e instanceof Error?e.message:'Could not import CSV.');}
    finally{setImporting(false);}
  };
  const updateRsvp=async(g:Guest,rsvp:string)=>{
    try{await api(`/api/guests/${g.id}`,{method:'PATCH',body:JSON.stringify({rsvp})});await loadPage();await refresh();toast('RSVP updated.');}
    catch(e){toast(e instanceof Error?e.message:'Could not update RSVP.');}
  };
  const pages=Math.max(1,Math.ceil(total/pageSize));
  return <>
    <section className="page-top"><div><h2>Guest contacts</h2><p>A phone number is never treated as consent by itself.</p></div><div className="header-actions"><label>Import into <select aria-label="Event for CSV import" value={eventId} onChange={e=>setEventId(e.target.value)} disabled={!events.length}>{events.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select></label><label className="primary" style={{cursor:'pointer'}}>{importing?'Importing…':'Import CSV'}<input type="file" accept=".csv,text/csv" disabled={importing||!events.length} style={{display:'none'}} onChange={e=>{void importFile(e.target.files?.[0]);e.target.value='';}}/></label><button className="primary" disabled={!events.length} onClick={()=>setOpen(true)}>+ Add guest</button></div></section>
    <section className="panel table-wrap">
      <div className="panelhead"><h3>Guest list</h3><span>{total} guests · Page {page} of {pages}</span></div>
      <div className="header-actions" style={{padding:'0 18px 16px'}}><input aria-label="Search guests" placeholder="Search name or phone" value={search} onChange={e=>{setPage(1);setSearch(e.target.value);}}/><select aria-label="Filter by event" value={filterEvent} onChange={e=>{setPage(1);setFilterEvent(e.target.value);}}><option value="all">All events</option>{events.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select></div>
      <table><thead><tr><th>Guest</th><th>Event</th><th>RSVP</th><th>Messaging permission</th></tr></thead><tbody>
        {rows.map(g=><tr key={g.id}><td><b>{g.name}</b><small>{g.phone}</small></td><td>{events.find(e=>e.id===g.event_id)?.name||'—'}</td><td><select aria-label={`RSVP for ${g.name}`} value={g.rsvp} onChange={e=>updateRsvp(g,e.target.value)}>{['Pending','Attending','Not Attending','Maybe'].map(x=><option key={x}>{x}</option>)}</select></td><td>{g.suppressed?<span className="danger">Suppressed</span>:g.consent?<span className="good">Recorded consent</span>:<span className="muted">Consent needed</span>}</td></tr>)}
      </tbody></table>
      {loading&&<p className="muted" style={{padding:'12px 18px'}}>Loading guests…</p>}
      {!loading&&!rows.length&&<Empty text={total?'No guests match this search.':'No guests yet. Add a guest or import a CSV.'}/>}
      <div className="header-actions" style={{justifyContent:'space-between',padding:'14px 18px'}}><span className="muted">Showing {rows.length} of {total}</span><div><button className="secondary" disabled={page<=1||loading} onClick={()=>setPage(p=>p-1)}>Previous</button>{' '}<button className="secondary" disabled={page>=pages||loading} onClick={()=>setPage(p=>p+1)}>Next</button></div></div>
      <p className="muted" style={{padding:'0 18px 14px'}}>CSV columns: name, phone, email, rsvp, consent, consent_source. Use international phone format such as +919876543210. Consent is imported only when explicitly marked true/yes/1 and a source is supplied.</p>
    </section>
    {open&&<Modal title="Add guest" close={()=>setOpen(false)}>
      <label>Event<select value={eventId} onChange={e=>setEventId(e.target.value)}>{events.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select></label>
      <label>Full name<input value={name} onChange={e=>setName(e.target.value)} /></label>
      <label>Phone number<input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+919876543210"/></label>
      <label className="check"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/> I have recorded messaging consent</label>
      {consent&&<label>Consent source<input value={source} onChange={e=>setSource(e.target.value)} placeholder="e.g. RSVP form, 9 Oct 2026"/></label>}
      <button className="primary wide" onClick={add}>Save guest</button>
    </Modal>}
  </>;
}
function Campaigns({events,toast}:{events:Event[];toast:(x:string)=>void}) {
  const [items,setItems]=useState<any[]>([]);
  const [eventId,setEventId]=useState(events[0]?.id||'');
  const [loading,setLoading]=useState(true);
  const load=async()=>{
    setLoading(true);
    try{const result=await api<{items:any[]}>('/api/campaigns');setItems(result.items||[]);}
    catch(e){toast(e instanceof Error?e.message:'Could not load campaigns.');}
    finally{setLoading(false);}
  };
  useEffect(()=>{void load();},[]);
  const create=async()=>{
    if(!eventId){toast('Create an event before creating a campaign.');return;}
    try{await api('/api/campaigns',{method:'POST',body:JSON.stringify({event_id:eventId,name:'Event reminder'})});await load();toast('Draft campaign created. Review it before confirming.');}
    catch(e){toast(e instanceof Error?e.message:'Could not create campaign');}
  };
  return <>
    <section className="page-top"><div><h2>Campaign review</h2><p>Sending remains disabled until the recipient eligibility preview is confirmed.</p></div><div className="header-actions"><select aria-label="Campaign event" value={eventId} onChange={e=>setEventId(e.target.value)} disabled={!events.length}>{events.map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select><button className="primary" disabled={!events.length} onClick={create}>Create draft</button></div></section>
    <section className="panel list">{loading?<Empty text="Loading campaigns…"/>:items.length?items.map(c=><CampaignRow key={c.id} c={c} onDone={load} toast={toast}/>):<Empty text="No campaigns yet. Create a draft for one of your events."/>}</section>
  </>;
}
function CampaignRow({c,onDone,toast}:{c:any;onDone:()=>void;toast:(x:string)=>void}) {
  const [preview,setPreview]=useState<any>(null);
  const [reviewing,setReviewing]=useState(false);
  const [sending,setSending]=useState(false);
  const review=async()=>{setReviewing(true);try{setPreview(await api(`/api/campaigns/${c.id}/preview`));}catch(e){toast(e instanceof Error?e.message:'Could not review campaign.');}finally{setReviewing(false);}};
  const confirm = async () => {
    if(!preview||preview.eligible>100){toast('Review the recipient count. This release supports up to 100 eligible recipients per campaign.');return;}
    setSending(true);
    try {
      const r=await api<any>(`/api/campaigns/${c.id}/confirm`,{method:'POST'});
      toast(`${r.sent} sent, ${r.failed} failed ${r.simulated?'(simulated demo delivery)':''}.`);
      await onDone();
    } catch (e) { toast(e instanceof Error ? e.message : 'Failed'); }
    finally{setSending(false);}
  };
  return <div className="campaign"><div><b>{c.name}</b><small>{c.event_name} · {c.status}</small>{preview&&<p className="preview">Eligible: <b>{preview.eligible}</b> · Skipped: <b>{preview.skipped}</b> {preview.simulated&&'· simulated delivery'} {preview.eligible>100&&'· split into smaller campaigns before sending'}</p>}</div><div>{c.status==='Draft'&&<><button className="secondary" disabled={reviewing||sending} onClick={review}>{reviewing?'Reviewing…':'Review'}</button>{preview&&<button className="primary" disabled={sending||preview.eligible>100} onClick={confirm}>{sending?'Sending…':'Confirm send'}</button>}</>}</div></div>
}
function Studio({events,toast}:{events:Event[];toast:(x:string)=>void}){const [eventId,setEventId]=useState(events[0]?.id||''),[recipient,setRecipient]=useState('Priya'),[purpose,setPurpose]=useState('Invitation'),[text,setText]=useState(''),[demo,setDemo]=useState(false),[loading,setLoading]=useState(false);const generate=async()=>{setLoading(true);try{const r=await api<{text:string;demo:boolean}>('/api/ai/generate',{method:'POST',body:JSON.stringify({event_id:eventId,recipient,purpose,language:'English',tone:'Festive',length:'Medium'})});setText(r.text);setDemo(r.demo)}catch(e){toast(e instanceof Error?e.message:'Could not generate copy')}finally{setLoading(false)}};return <section className="studio"><div className="panel studio-controls"><p className="eyebrow">VERIFIED-DATA-ONLY COPY</p><h2>AI message studio</h2><p>The assistant receives stored event facts only. Always preview, edit, and approve copy before campaign use.</p><label>Event<select value={eventId} onChange={e=>setEventId(e.target.value)}>{events.map(e=><option value={e.id}>{e.name}</option>)}</select></label><label>Recipient name<input value={recipient} onChange={e=>setRecipient(e.target.value)}/></label><label>Purpose<select value={purpose} onChange={e=>setPurpose(e.target.value)}>{['Invitation','Registration confirmation','Reminder','Update','Thank you','FAQ'].map(x=><option>{x}</option>)}</select></label><button className="primary wide" disabled={loading||!eventId} onClick={generate}><Sparkles size={16}/>{loading?'Generating…':'Generate message'}</button></div><div className="panel message-preview"><div className="panelhead"><h3>Preview</h3>{demo&&<span className="pill">Local demo copy</span>}</div>{text?<><textarea value={text} onChange={e=>setText(e.target.value)}/><p className="muted">Edited copy is not sent automatically. Create a reviewed campaign to continue.</p></>:<Empty text="Generate a message to see it here."/>}</div></section>}
function Inbox({messages}:{messages:any[]}){return <><section className="page-top"><div><h2>Incoming & delivery inbox</h2><p>Webhook events and delivery records are auditable. Simulated status is never presented as live delivery.</p></div></section><section className="panel list">{messages.length?messages.map(m=><div className="message" key={m.id}><span className="message-icon"><MessageCircle/></span><div><b>{m.direction==='inbound'?'Incoming message':'Outbound message'} {m.simulated?'· simulated':''}</b><p>{m.content}</p><small>{m.status} · {new Date(m.created_at).toLocaleString()}</small></div></div>):<Empty text="No messages have been received or sent yet."/>}</section></>}
function Templates({toast}:{toast:(x:string)=>void}){const [items,setItems]=useState<any[]>([]);const [name,setName]=useState('');const load=()=>api<{items:any[]}>('/api/templates').then(x=>setItems(x.items));useEffect(()=>{load()},[]);const save=async()=>{try{await api('/api/templates',{method:'POST',body:JSON.stringify({name,category:'UTILITY',body:'Hello {{1}}, event update.',approved:false})});setName('');load();toast('Template saved as unapproved. Meta approval is required in live mode.')}catch(e){toast(e instanceof Error?e.message:'Invalid template')}};return <><section className="page-top"><div><h2>Message templates</h2><p>Mark a template approved only after it has been approved by Meta.</p></div></section><section className="panel"><div className="inline-form"><input value={name} onChange={e=>setName(e.target.value)} placeholder="New template name"/><button className="primary" onClick={save}>Add template</button></div><div className="list">{items.map(t=><div className="campaign" key={t.id}><div><b>{t.name}</b><small>{t.category} · {t.body}</small></div><span className={t.approved?'good':'pill'}>{t.approved?'Approved':'Unapproved'}</span></div>)}</div></section></>}
function SettingsPage({toast}:{toast:(x:string)=>void}){const [status,setStatus]=useState<any>(null);const [phone,setPhone]=useState('');const check=async()=>{const s=await api('/api/settings/whatsapp');setStatus(s)};const optout=async()=>{try{await api('/api/suppressions',{method:'POST',body:JSON.stringify({phone,reason:'Organizer-managed opt-out'})});setPhone('');toast('Contact suppressed. Future campaigns will skip this number.')}catch(e){toast(e instanceof Error?e.message:'Could not suppress contact')}};return <div className="settings-grid"><section className="panel"><p className="eyebrow">OFFICIAL CLOUD API</p><h2>WhatsApp connection</h2><p>EventWiz only uses Meta's official WhatsApp Business Platform Cloud API.</p><button className="secondary" onClick={check}>Verify server configuration</button>{status&&<div className={status.connected?'connection yes':'connection no'}><b>{status.connected?'Connected & verified':'Not connected'}</b><p>{status.phone||status.reason}</p></div>}</section><section className="panel"><p className="eyebrow">CONSENT & OPT-OUTS</p><h2>Suppression list</h2><p>STOP and UNSUBSCRIBE must be respected. Adding a number revokes its sending permission.</p><div className="inline-form"><input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+919876543210"/><button className="danger-btn" onClick={optout}>Suppress</button></div></section><section className="panel full"><p className="eyebrow">WEBHOOK GUIDE</p><h3>Configure Meta safely</h3><ol><li>Set a public HTTPS callback URL: <code>/api/webhooks/whatsapp</code>.</li><li>Use the server-side <code>WHATSAPP_VERIFY_TOKEN</code> for Meta verification.</li><li>Subscribe to the <code>messages</code> field.</li><li>Set <code>META_APP_SECRET</code>; every POST is checked using HMAC SHA-256.</li></ol></section></div>}
function Modal({title,close,children}:{title:string;close:()=>void;children:any}){return <div className="modalback"><div className="modal"><div className="panelhead"><h2>{title}</h2><button className="iconbutton" onClick={close}><X/></button></div>{children}</div></div>}

type Service = {
  id: string;
  name: string;
  category: string;
  price: number;
  pricingType: string;
  description: string;
  inclusions?: string[];
  addOns?: string[];
  availability?: string;
  location?: string;
  published?: boolean | number;
  images?: { id?: string; path?: string; url?: string }[];
};

function ServicesPage({ toast }: { toast: (x: string) => void }) {
  const [items, setItems] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Decoration');
  const [price, setPrice] = useState('0');
  const [pricingType, setPricingType] = useState('fixed');
  const [description, setDescription] = useState('');
  const [availability, setAvailability] = useState('Available');
  const [location, setLocation] = useState('');
  const [published, setPublished] = useState(true);

  const load = async () => {
    setLoading(true);

    try {
      const result = await api<{ items: Service[] }>('/api/services');
      setItems(result.items || []);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Services load nahi hui');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const reset = () => {
    setEditing(null);
    setName('');
    setCategory('Decoration');
    setPrice('0');
    setPricingType('fixed');
    setDescription('');
    setAvailability('Available');
    setLocation('');
    setPublished(true);
  };

  const edit = (s: Service) => {
    setEditing(s.id);
    setName(s.name || '');
    setCategory(s.category || 'Other');
    setPrice(String(s.price ?? 0));
    setPricingType(s.pricingType || 'fixed');
    setDescription(s.description || '');
    setAvailability(s.availability || 'Available');
    setLocation(s.location || '');
    setPublished(Boolean(s.published));

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const save = async () => {
    if (!name.trim()) {
      toast('Service ka naam likho');
      return;
    }

    const numericPrice = Number(price);

    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      toast('Valid price enter karo');
      return;
    }

    setSaving(true);

    try {
      const payload = {
        name: name.trim(),
        category,
        price: numericPrice,
        pricingType,
        description: description.trim(),
        availability,
        location: location.trim(),
        published
      };

      const result = await api<{ item?: Service; id?: string }>(
        editing ? `/api/services/${editing}` : '/api/services',
        {
          method: editing ? 'PATCH' : 'POST',
          body: JSON.stringify(payload)
        }
      );

      const serviceId = editing || result.item?.id || result.id;

      reset();
      await load();
      toast(editing ? 'Service update ho gayi!' : 'Service add ho gayi!');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Service save nahi hui');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!window.confirm('Kya tum is service ko delete karna chahte ho?')) {
      return;
    }

    try {
      await api(`/api/services/${id}`, { method: 'DELETE' });
      await load();
      toast('Service delete ho gayi');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Delete nahi hui');
    }
  };

  const togglePublish = async (s: Service) => {
    try {
      await api(`/api/services/${s.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ published: !s.published })
      });

      await load();
      toast(s.published ? 'Service unpublished' : 'Service published');
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Status update nahi hua');
    }
  };

  return (
    <>
      <section className="page-top">
        <div>
          <h2>Services Catalog</h2>
          <p>Apni event services, prices aur availability manage karo. Image uploads launch ke baad enable honge.</p>
        </div>
        <span className="pill">{items.length} services</span>
      </section>

      <section className="panel" style={{ marginBottom: 22 }}>
        <div className="panelhead">
          <h3>{editing ? 'Edit service' : 'Add a service'}</h3>
          {editing && (
            <button className="secondary" onClick={reset}>
              Cancel edit
            </button>
          )}
        </div>

        <div className="service-form-grid">
          <label>
            Service name
            <input
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Wedding Decoration"
            />
          </label>

          <label>
            Category
            <select value={category} onChange={e => setCategory(e.target.value)}>
              {[
                'Decoration',
                'Catering',
                'Photography',
                'Venue',
                'Music',
                'Lighting',
                'Planning',
                'Other'
              ].map(x => <option key={x}>{x}</option>)}
            </select>
          </label>

          <label>
            Price (₹)
            <input
              type="number"
              min="0"
              value={price}
              onChange={e => setPrice(e.target.value)}
            />
          </label>

          <label>
            Pricing type
            <select
              value={pricingType}
              onChange={e => setPricingType(e.target.value)}
            >
              <option value="fixed">Fixed price</option>
              <option value="starting">Starting from</option>
              <option value="quote">Request a quote</option>
            </select>
          </label>

          <label>
            Availability
            <select
              value={availability}
              onChange={e => setAvailability(e.target.value)}
            >
              <option>Available</option>
              <option value="Limited">Limited availability</option>
              <option>Unavailable</option>
            </select>
          </label>

          <label>
            Location
            <input
              value={location}
              onChange={e => setLocation(e.target.value)}
              placeholder="City or service area"
            />
          </label>
        </div>

        <label>
          Description
          <textarea
            style={{ minHeight: 100 }}
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Service mein kya included hai?"
          />
        </label>

        <label className="check">
          <input
            type="checkbox"
            checked={published}
            onChange={e => setPublished(e.target.checked)}
          />
          Publish this service
        </label>

        <button className="primary" disabled={saving} onClick={save}>
          <Plus size={16} />
          {saving ? 'Saving…' : editing ? 'Save changes' : 'Add service'}
        </button>
      </section>

      <section className="panel">
        <div className="panelhead">
          <h3>Your services</h3>
          <button className="secondary" onClick={() => void load()}>
            Refresh
          </button>
        </div>

        {loading ? (
          <Empty text="Loading services…" />
        ) : items.length === 0 ? (
          <Empty text="Abhi koi service nahi hai. Upar se apni first service add karo." />
        ) : (
          <div className="service-grid">
            {items.map(s => (
              <article className="service-card" key={s.id}>
                {s.images?.[0]?.path || s.images?.[0]?.url ? (
                  <img
                    className="service-image"
                    src={s.images[0].path || s.images[0].url}
                    alt={s.name}
                  />
                ) : (
                  <div className="service-image service-placeholder">
                    <Package size={34} />
                  </div>
                )}

                <div className="service-card-body">
                  <div className="service-card-top">
                    <span className="pill">{s.category}</span>
                    <span className={s.published ? 'good' : 'muted'}>
                      {s.published ? 'Published' : 'Unpublished'}
                    </span>
                  </div>

                  <h3>{s.name}</h3>
                  <p>{s.description || 'No description added.'}</p>

                  <strong className="service-price">
                    {s.pricingType === 'quote'
                      ? 'Request a quote'
                      : `${s.pricingType === 'starting' ? 'From ' : ''}₹${Number(s.price || 0).toLocaleString('en-IN')}`}
                  </strong>

                  <small>
                    {s.availability || 'Availability not set'}
                    {s.location ? ` · ${s.location}` : ''}
                  </small>

                  <div className="service-actions">
                    <button className="secondary" onClick={() => edit(s)}>
                      <Pencil size={14} /> Edit
                    </button>

                    <button
                      className="secondary"
                      onClick={() => void togglePublish(s)}
                    >
                      {s.published ? <EyeOff size={14} /> : <Eye size={14} />}
                      {s.published ? 'Unpublish' : 'Publish'}
                    </button>

                    <button
                      className="danger-btn"
                      onClick={() => void remove(s.id)}
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
