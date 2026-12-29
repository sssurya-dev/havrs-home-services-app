import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle, ArrowRight, CalendarDays, Check, CheckCircle2, ChevronDown, Clock3,
  Hammer, Home, LogOut, MapPin, Paintbrush, Plus, RefreshCw, ShieldCheck, Sparkles,
  Star, UploadCloud, UserRound, Wrench, Zap, SprayCan, BriefcaseBusiness, X, Menu
} from 'lucide-react';
import api, { API_ORIGIN, getErrorMessage } from './api';

const SERVICES = [
  { value: 'plumber', label: 'Plumber', icon: Wrench, tint: 'blue' },
  { value: 'electrician', label: 'Electrician', icon: Zap, tint: 'amber' },
  { value: 'carpenter', label: 'Carpenter', icon: Hammer, tint: 'purple' },
  { value: 'cleaner', label: 'Cleaner', icon: SprayCan, tint: 'green' },
  { value: 'painter', label: 'Painter', icon: Paintbrush, tint: 'rose' }
];
const TIME_SLOTS = ['09:00', '11:00', '14:00', '16:00'];
const toLocalDateInput = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const today = () => toLocalDateInput(new Date());
const tomorrow = () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return toLocalDateInput(date);
};
const serviceLabel = (value) => SERVICES.find((item) => item.value === value)?.label || value;
const prettyDate = (value) => {
  if (!value) return 'Date not set';
  const date = new Date(value.length === 16 ? `${value}:00` : value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
};
const currency = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;

function Brand({ compact = false }) {
  return (
    <div className={`brand ${compact ? 'brand-compact' : ''}`}>
      <span className="brand-mark"><Home size={17} strokeWidth={2.5} /></span>
      <span className="brand-name">havrs<span>.</span></span>
    </div>
  );
}

function Toast({ toast, onClose }) {
  if (!toast) return null;
  return (
    <div className={`toast toast-${toast.type || 'success'}`} role="status">
      {toast.type === 'error' ? <AlertTriangle size={17} /> : <CheckCircle2 size={17} />}
      <span>{toast.message}</span>
      <button className="icon-button toast-close" onClick={onClose} aria-label="Dismiss"><X size={15} /></button>
    </div>
  );
}

function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [role, setRole] = useState('customer');
  const [form, setForm] = useState({ name: '', email: 'customer@havrs.demo', password: 'Demo@123', area: 'Peelamedu', service: 'plumber', price: '350' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const route = mode === 'login' ? '/auth/login' : '/auth/register';
      const payload = mode === 'login' ? { email: form.email, password: form.password } : { ...form, role };
      const response = await api.post(route, payload);
      onAuth(response.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-shell">
        <section className="auth-story">
          <Brand />
          <div className="story-content">
            <span className="eyebrow eyebrow-light">HOME CARE, MADE SIMPLE</span>
            <h1>The right help for every home problem.</h1>
            <p>Describe what’s wrong. Get matched with the right professional. Book a time that works for you.</p>
            <div className="story-points">
              <div><span className="point-icon"><Sparkles size={17} /></span><span>AI-powered problem finder</span></div>
              <div><span className="point-icon"><ShieldCheck size={17} /></span><span>Local service professionals</span></div>
              <div><span className="point-icon"><CalendarDays size={17} /></span><span>Simple, reliable bookings</span></div>
            </div>
          </div>
          <div className="story-footer">A home services demo experience by HAVRS</div>
        </section>

        <section className="auth-panel">
          <div className="auth-topline"><span>Welcome to HAVRS</span><span className="status-pill"><i /> Demo environment</span></div>
          <div className="auth-heading">
            <h2>{mode === 'login' ? 'Sign in to your account' : 'Create your account'}</h2>
            <p>{mode === 'login' ? 'Pick up where you left off.' : 'A few details and you’re ready to go.'}</p>
          </div>
          <form onSubmit={submit} className="auth-form">
            {mode === 'register' && <>
              <label>Full name<input value={form.name} onChange={(e) => update('name', e.target.value)} placeholder="Your name" required /></label>
              <label>I am joining as
                <select value={role} onChange={(e) => setRole(e.target.value)}>
                  <option value="customer">Customer</option><option value="provider">Service provider</option>
                </select>
              </label>
              <label>Area<input value={form.area} onChange={(e) => update('area', e.target.value)} placeholder="e.g. Peelamedu" required /></label>
              {role === 'provider' && <div className="form-row">
                <label>Service<select value={form.service} onChange={(e) => update('service', e.target.value)}>{SERVICES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select></label>
                <label>Visit price (₹)<input type="number" min="100" value={form.price} onChange={(e) => update('price', e.target.value)} /></label>
              </div>}
            </>}
            <label>Email address<input type="email" value={form.email} onChange={(e) => update('email', e.target.value)} placeholder="you@example.com" required /></label>
            <label>Password<input type="password" value={form.password} onChange={(e) => update('password', e.target.value)} placeholder="At least 8 characters" required minLength={8} /></label>
            {error && <div className="inline-error"><AlertTriangle size={16} />{error}</div>}
            <button className="button button-primary button-full" disabled={busy} type="submit">{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}<ArrowRight size={17} /></button>
          </form>
          <div className="auth-switch">{mode === 'login' ? 'New to HAVRS?' : 'Already have an account?'} <button onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>{mode === 'login' ? 'Create an account' : 'Sign in'}</button></div>
          <div className="demo-note"><strong>Demo login</strong><span>customer@havrs.demo</span><span>Password: Demo@123</span><small>Provider accounts are listed in the project README.</small></div>
        </section>
      </div>
    </div>
  );
}

function Header({ user, active, onNavigate, onLogout }) {
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Brand />
        <nav className="main-nav">
          {user.role === 'customer' ? <>
            <button className={active === 'find' ? 'nav-active' : ''} onClick={() => onNavigate('find')}><Sparkles size={16} />Find a service</button>
            <button className={active === 'bookings' ? 'nav-active' : ''} onClick={() => onNavigate('bookings')}><CalendarDays size={16} />My bookings</button>
          </> : <>
            <button className={active === 'jobs' ? 'nav-active' : ''} onClick={() => onNavigate('jobs')}><BriefcaseBusiness size={16} />My jobs</button>
            <button className={active === 'availability' ? 'nav-active' : ''} onClick={() => onNavigate('availability')}><Clock3 size={16} />Availability</button>
          </>}
        </nav>
        <div className="account-area">
          <div className="account-avatar">{user.name?.charAt(0)?.toUpperCase() || 'H'}</div>
          <div className="account-copy"><strong>{user.name}</strong><span>{user.role === 'customer' ? 'Customer' : 'Service provider'}</span></div>
          <button className="icon-button logout-button" onClick={onLogout} title="Sign out"><LogOut size={17} /></button>
        </div>
      </div>
    </header>
  );
}

function ServiceIcon({ service, size = 19 }) {
  const Icon = SERVICES.find((s) => s.value === service)?.icon || Wrench;
  return <Icon size={size} />;
}

function CustomerFind({ user, onToast, onOpenBookings }) {
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [problemId, setProblemId] = useState(null);
  const [providers, setProviders] = useState([]);
  const [emergency, setEmergency] = useState('');
  const [manualMode, setManualMode] = useState(false);
  const [manualService, setManualService] = useState('plumber');
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [bookingDate, setBookingDate] = useState(tomorrow());
  const [availableSlots, setAvailableSlots] = useState([]);
  const [selectedTime, setSelectedTime] = useState('');
  const [slotsBusy, setSlotsBusy] = useState(false);
  const [bookingBusy, setBookingBusy] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const fetchProviders = async (service) => {
    const response = await api.get('/providers', { params: { service, area: user.area } });
    setProviders(response.data.providers || []);
  };

  const analyze = async (event) => {
    event?.preventDefault();
    if (description.trim().length < 8) return onToast('Please describe the issue in a little more detail.', 'error');
    setBusy(true); setEmergency(''); setAnalysis(null); setProblemId(null); setProviders([]); setManualMode(false);
    try {
      const form = new FormData();
      form.append('description', description.trim());
      if (photo) form.append('photo', photo);
      const response = await api.post('/problems/analyze', form);
      if (response.data.emergency) {
        setEmergency(response.data.emergency_message);
      } else if (response.data.aiUnavailable) {
        setManualMode(true);
        onToast('AI finder unavailable. Manual service selection is ready.', 'error');
      } else if (response.data.needsClarification) {
        setAnalysis({ ...response.data.analysis, needsClarification: true });
      } else {
        setAnalysis(response.data.analysis);
        setProblemId(response.data.problemId);
        await fetchProviders(response.data.analysis.service);
      }
    } catch (error) {
      onToast(getErrorMessage(error), 'error');
    } finally { setBusy(false); }
  };

  const continueManually = async () => {
    setBusy(true);
    try {
      const form = new FormData();
      form.append('description', description.trim());
      form.append('service', manualService);
      if (photo) form.append('photo', photo);
      const response = await api.post('/problems/manual', form);
      setAnalysis(response.data.analysis);
      setProblemId(response.data.problemId);
      setManualMode(false);
      await fetchProviders(manualService);
    } catch (error) { onToast(getErrorMessage(error), 'error'); }
    finally { setBusy(false); }
  };

  const loadSlots = async (provider, date) => {
    setSlotsBusy(true); setAvailableSlots([]); setSelectedTime('');
    try {
      const response = await api.get(`/providers/${provider.id}/slots`, { params: { date } });
      setAvailableSlots(response.data.slots || []);
    } catch (error) { onToast(getErrorMessage(error), 'error'); }
    finally { setSlotsBusy(false); }
  };

  const openBooking = async (provider) => {
    setSelectedProvider(provider);
    setBookingDate(tomorrow());
    await loadSlots(provider, tomorrow());
  };

  const createBooking = async () => {
    if (!selectedTime) return onToast('Choose an available time slot.', 'error');
    setBookingBusy(true);
    try {
      await api.post('/bookings', { providerId: selectedProvider.id, problemId, date: bookingDate, time: selectedTime });
      setSelectedProvider(null);
      onToast('Booking request sent. You can track it in My bookings.');
      onOpenBookings();
    } catch (error) { onToast(getErrorMessage(error), 'error'); await loadSlots(selectedProvider, bookingDate); }
    finally { setBookingBusy(false); }
  };

  const clearFinder = () => {
    setDescription(''); setPhoto(null); setAnalysis(null); setProblemId(null); setProviders([]); setEmergency(''); setManualMode(false);
  };

  return (
    <>
      <div className="welcome-row">
        <div><span className="eyebrow">YOUR HOME, IN GOOD HANDS</span><h1>What needs fixing today?</h1><p>Tell us what’s happening at home. We’ll help you find the right professional.</p></div>
        <div className="welcome-badge"><span><ShieldCheck size={19} /></span><div><strong>Trusted local help</strong><small>Book with confidence</small></div></div>
      </div>

      <div className="finder-layout">
        <section className="finder-card panel">
          <div className="section-heading">
            <div className="section-icon icon-ai"><Sparkles size={19} /></div>
            <div><h2>AI Problem Finder</h2><p>Describe the issue in your own words</p></div>
            <span className="ai-chip"><i /> AI ASSISTED</span>
          </div>
          <form onSubmit={analyze}>
            <label className="field-label" htmlFor="problem-description">What’s going on?</label>
            <textarea id="problem-description" rows="5" maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="For example: Water is dripping from the kitchen ceiling near the light…" />
            <div className="textarea-footer"><span>{description.length}/2000</span><span>More detail helps us find a better match.</span></div>
            <div className="upload-row">
              <label className="upload-button"><UploadCloud size={17} /><span>{photo ? photo.name : 'Add a photo (optional)'}</span><input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setPhoto(e.target.files?.[0] || null)} /></label>
              {photo && <button className="text-button" type="button" onClick={() => setPhoto(null)}>Remove</button>}
              <span className="upload-hint">JPG, PNG or WEBP · Up to 5 MB</span>
            </div>
            <button className="button button-primary analyze-button" type="submit" disabled={busy}>{busy ? <><span className="spinner" /> Finding the right service…</> : <><Sparkles size={17} /> Find the right service <ArrowRight size={17} /></>}</button>
          </form>

          {emergency && <div className="emergency-card" role="alert"><div className="emergency-title"><AlertTriangle size={20} /> Emergency warning</div><p>{emergency}</p><small>Emergency situations are not handled through routine bookings.</small></div>}

          {manualMode && <div className="manual-card"><strong>Choose a service to continue</strong><p>The AI finder is not responding right now. You can still browse providers.</p><div className="manual-controls"><select value={manualService} onChange={(e) => setManualService(e.target.value)}>{SERVICES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select><button className="button button-dark" onClick={continueManually} disabled={busy}>Continue <ArrowRight size={15} /></button></div></div>}

          {analysis && <div className="analysis-result">
            <div className="analysis-top"><div><span className="eyebrow">{analysis.manual ? 'MANUAL SERVICE SELECTION' : 'YOUR AI SUGGESTION'}</span><h3>{analysis.service ? serviceLabel(analysis.service) : 'A little more detail needed'}</h3></div><span className={`urgency urgency-${analysis.urgency || 'low'}`}>{analysis.urgency || 'low'} urgency</span></div>
            <p className="analysis-reason">{analysis.reason}</p>
            {analysis.follow_up_question && <div className="follow-up"><strong>One quick question</strong><p>{analysis.follow_up_question}</p><button className="text-button" onClick={() => { setDescription((current) => current + (current.trim() ? '\n' : '') + 'Additional detail: '); setAnalysis(null); }}>Add more detail</button></div>}
            {analysis.safety_tip && <div className="safety-tip"><ShieldCheck size={17} /><div><strong>Safety tip</strong><span>{analysis.safety_tip}</span></div></div>}
            {analysis.confidence > 0 && <div className="confidence-line"><span>Match confidence</span><strong>{Math.round(analysis.confidence * 100)}%</strong></div>}
          </div>}
        </section>

        <aside className="finder-aside">
          <div className="aside-card area-card"><div className="aside-icon"><MapPin size={18} /></div><div><span>YOUR AREA</span><strong>{user.area || 'Coimbatore'}</strong><small>Local professionals first</small></div></div>
          <div className="aside-card safety-card"><div className="aside-icon"><ShieldCheck size={18} /></div><div><strong>Safety comes first</strong><p>Gas, fire or electric shock? We’ll show an emergency warning before anything else.</p></div></div>
          <div className="aside-steps"><span className="eyebrow">HOW IT WORKS</span><div className="step"><b>01</b><div><strong>Describe</strong><small>Tell us what’s wrong.</small></div></div><div className="step"><b>02</b><div><strong>Get matched</strong><small>See the right type of expert.</small></div></div><div className="step"><b>03</b><div><strong>Book a visit</strong><small>Choose a free time slot.</small></div></div></div>
        </aside>
      </div>

      {providers.length > 0 && analysis?.service && <section className="providers-section">
        <div className="providers-heading"><div><span className="eyebrow">YOUR MATCHES</span><h2>Available {serviceLabel(analysis.service).toLowerCase()}s</h2><p>Professionals who can help with this kind of issue.</p></div><span className="result-count">{providers.length} professionals</span></div>
        <div className="provider-grid">{providers.map((provider) => <ProviderCard key={provider.id} provider={provider} onBook={() => openBooking(provider)} />)}</div>
      </section>}

      {analysis && providers.length === 0 && analysis.service && <div className="empty-state compact-empty"><SearchIcon /><strong>No matching professionals yet</strong><p>Try another service area or check back later.</p></div>}

      {selectedProvider && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedProvider(null); }}><div className="modal-card">
        <div className="modal-heading"><div><span className="eyebrow">BOOK A VISIT</span><h2>{selectedProvider.business_name}</h2><p>{serviceLabel(selectedProvider.service)} · {selectedProvider.area}</p></div><button className="icon-button" onClick={() => setSelectedProvider(null)}><X size={19} /></button></div>
        <div className="booking-summary"><span>Estimated visit price</span><strong>{currency(selectedProvider.price)}</strong></div>
        <label className="field-label" htmlFor="booking-date">Choose a date</label><input id="booking-date" className="date-input" type="date" min={today()} value={bookingDate} onChange={(e) => { setBookingDate(e.target.value); loadSlots(selectedProvider, e.target.value); }} />
        <div className="field-label slot-label">Available time slots</div>
        {slotsBusy ? <div className="slots-loading"><span className="spinner" /> Checking available times…</div> : availableSlots.length ? <div className="slot-grid">{availableSlots.map((slot) => <button key={slot} className={`slot-button ${selectedTime === slot ? 'slot-selected' : ''}`} onClick={() => setSelectedTime(slot)}>{slot}</button>)}</div> : <div className="no-slots">No free times for this date. Please select another day.</div>}
        <div className="modal-actions"><button className="button button-secondary" onClick={() => setSelectedProvider(null)}>Cancel</button><button className="button button-primary" onClick={createBooking} disabled={bookingBusy || !selectedTime}>{bookingBusy ? 'Booking…' : 'Confirm booking'}<ArrowRight size={16} /></button></div>
        <small className="modal-note">Your request will be sent to the professional for confirmation.</small>
      </div></div>}
    </>
  );
}

function SearchIcon() { return <RefreshCw size={20} />; }

function ProviderCard({ provider, onBook }) {
  return (
    <article className="provider-card">
      <div className="provider-card-top"><div className={`provider-avatar avatar-${provider.service}`}><ServiceIcon service={provider.service} size={22} /></div><span className="verified"><CheckCircle2 size={14} /> Listed</span></div>
      <h3>{provider.business_name}</h3><p className="provider-contact">{provider.contact_name}</p>
      <div className="provider-meta"><span><MapPin size={14} />{provider.area}</span><span className="rating"><Star size={14} fill="currentColor" />{Number(provider.rating).toFixed(1)} <small>({provider.review_count})</small></span></div>
      <p className="provider-description">{provider.description}</p>
      <div className="provider-card-bottom"><div><strong>{currency(provider.price)}</strong><small>per visit · estimated</small></div><button className="button button-dark button-small" onClick={onBook}>Book <ArrowRight size={15} /></button></div>
    </article>
  );
}

function CustomerBookings({ onToast }) {
  const [bookings, setBookings] = useState([]);
  const [busy, setBusy] = useState(true);
  const [ratingFor, setRatingFor] = useState(null);
  const [rating, setRating] = useState(5);
  const [review, setReview] = useState('');
  const [saving, setSaving] = useState(false);

  const refresh = async () => {
    setBusy(true);
    try { const response = await api.get('/bookings/mine'); setBookings(response.data.bookings || []); }
    catch (error) { onToast(getErrorMessage(error), 'error'); }
    finally { setBusy(false); }
  };
  useEffect(() => { refresh(); }, []);

  const submitRating = async () => {
    setSaving(true);
    try {
      await api.patch(`/bookings/${ratingFor.id}/rating`, { rating, review });
      onToast('Thank you for sharing your feedback.'); setRatingFor(null); setRating(5); setReview(''); refresh();
    } catch (error) { onToast(getErrorMessage(error), 'error'); }
    finally { setSaving(false); }
  };

  return (
    <section className="page-section">
      <div className="page-heading"><div><span className="eyebrow">YOUR ACTIVITY</span><h1>My bookings</h1><p>Keep track of every home service request.</p></div><button className="button button-secondary" onClick={refresh}><RefreshCw size={16} />Refresh</button></div>
      {busy ? <div className="loading-state"><span className="spinner" /> Loading your bookings…</div> : bookings.length ? <div className="booking-list">{bookings.map((booking) => <article className="booking-card" key={booking.id}>
        <div className={`booking-service-icon avatar-${booking.service}`}><ServiceIcon service={booking.service} /></div>
        <div className="booking-main"><div className="booking-title-row"><h3>{booking.business_name}</h3><StatusPill status={booking.status} /></div><p>{booking.problem_description}</p><div className="booking-details"><span><CalendarDays size={14} />{prettyDate(booking.slot_start)}</span><span><MapPin size={14} />{booking.provider_area}</span><span><Star size={14} />{Number(booking.provider_rating).toFixed(1)} provider rating</span></div>
          {booking.status === 'completed' && booking.rating && <div className="your-rating">Your rating: {'★'.repeat(booking.rating)}{'☆'.repeat(5 - booking.rating)} {booking.review && <span>“{booking.review}”</span>}</div>}
        </div>
        <div className="booking-action">{booking.status === 'completed' && !booking.rating ? <button className="button button-secondary button-small" onClick={() => { setRatingFor(booking); setRating(5); }}>Rate service <Star size={14} /></button> : <span className="booking-price">{currency(booking.price)}</span>}</div>
      </article>)}</div> : <div className="empty-state"><div className="empty-icon"><CalendarDays size={25} /></div><h3>No bookings yet</h3><p>Your appointments will appear here after you book a service professional.</p></div>}

      {ratingFor && <div className="modal-backdrop"><div className="modal-card rating-modal"><div className="modal-heading"><div><span className="eyebrow">SHARE YOUR EXPERIENCE</span><h2>Rate your service</h2><p>{ratingFor.business_name}</p></div><button className="icon-button" onClick={() => setRatingFor(null)}><X size={19} /></button></div><div className="star-picker">{[1, 2, 3, 4, 5].map((value) => <button key={value} aria-label={`${value} stars`} onClick={() => setRating(value)}><Star size={31} fill={value <= rating ? 'currentColor' : 'none'} /></button>)}</div><label className="field-label">Add a comment (optional)</label><textarea rows="3" value={review} onChange={(e) => setReview(e.target.value)} placeholder="How was the service?" /><div className="modal-actions"><button className="button button-secondary" onClick={() => setRatingFor(null)}>Cancel</button><button className="button button-primary" onClick={submitRating} disabled={saving}>{saving ? 'Submitting…' : 'Submit rating'}</button></div></div></div>}
    </section>
  );
}

function StatusPill({ status }) {
  const label = { pending: 'Awaiting response', accepted: 'Confirmed', rejected: 'Declined', completed: 'Completed', cancelled: 'Cancelled' }[status] || status;
  return <span className={`status-pill status-${status}`}>{label}</span>;
}

function ProviderJobs({ onToast }) {
  const [bookings, setBookings] = useState([]);
  const [busy, setBusy] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const refresh = async () => {
    setBusy(true);
    try { const response = await api.get('/bookings/mine'); setBookings(response.data.bookings || []); }
    catch (error) { onToast(getErrorMessage(error), 'error'); }
    finally { setBusy(false); }
  };
  useEffect(() => { refresh(); }, []);

  const updateStatus = async (booking, status) => {
    setUpdatingId(booking.id);
    try { await api.patch(`/bookings/${booking.id}/status`, { status }); onToast(`Job marked ${status}.`); refresh(); }
    catch (error) { onToast(getErrorMessage(error), 'error'); }
    finally { setUpdatingId(null); }
  };

  return (
    <section className="page-section">
      <div className="page-heading"><div><span className="eyebrow">PROVIDER WORKSPACE</span><h1>My jobs</h1><p>Review customer requests and keep each job up to date.</p></div><button className="button button-secondary" onClick={refresh}><RefreshCw size={16} />Refresh</button></div>
      {busy ? <div className="loading-state"><span className="spinner" /> Loading your jobs…</div> : bookings.length ? <div className="provider-jobs-list">{bookings.map((booking) => <article className="job-card" key={booking.id}>
        <div className="job-card-head"><div><span className="eyebrow">JOB #{String(booking.id).padStart(4, '0')}</span><h3>{booking.customer_name}</h3><p>{booking.customer_email}</p></div><StatusPill status={booking.status} /></div>
        <div className="job-problem"><span className="job-label">CUSTOMER PROBLEM</span><p>{booking.problem_description}</p>{booking.urgency === 'high' && <span className="urgency urgency-high">High urgency</span>}</div>
        {booking.photo_path && <a className="photo-link" href={`${API_ORIGIN}${booking.photo_path}`} target="_blank" rel="noreferrer">View attached photo <ArrowRight size={14} /></a>}
        <div className="job-footer"><div><span><CalendarDays size={14} />{prettyDate(booking.slot_start)}</span><span><MapPin size={14} />{booking.customer_area}</span></div><div className="job-actions">
          {booking.status === 'pending' && <><button className="button button-secondary button-small" disabled={updatingId === booking.id} onClick={() => updateStatus(booking, 'rejected')}><X size={14} />Decline</button><button className="button button-primary button-small" disabled={updatingId === booking.id} onClick={() => updateStatus(booking, 'accepted')}><Check size={14} />Accept</button></>}
          {booking.status === 'accepted' && <button className="button button-primary button-small" disabled={updatingId === booking.id} onClick={() => updateStatus(booking, 'completed')}><CheckCircle2 size={14} />Mark completed</button>}
          {booking.status === 'completed' && <span className="completed-note"><CheckCircle2 size={15} />Job completed</span>}
          {booking.status === 'rejected' && <span className="declined-note">Request declined</span>}
        </div></div>
      </article>)}</div> : <div className="empty-state"><div className="empty-icon"><BriefcaseBusiness size={25} /></div><h3>No jobs assigned yet</h3><p>New customer booking requests will show up here.</p></div>}
    </section>
  );
}

function ProviderAvailability({ onToast }) {
  const [provider, setProvider] = useState(null);
  const [slots, setSlots] = useState([]);
  const [busy, setBusy] = useState(true);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    api.get('/provider/me').then((response) => { setProvider(response.data.provider); setSlots(response.data.provider.availability || []); })
      .catch((error) => onToast(getErrorMessage(error), 'error')).finally(() => setBusy(false));
  }, []);
  const toggle = (slot) => setSlots((current) => current.includes(slot) ? current.filter((item) => item !== slot) : [...current, slot].sort());
  const save = async () => {
    setSaving(true);
    try { const response = await api.patch('/provider/availability', { slots }); setSlots(response.data.availability); onToast('Your availability has been saved.'); }
    catch (error) { onToast(getErrorMessage(error), 'error'); }
    finally { setSaving(false); }
  };
  if (busy) return <div className="loading-state"><span className="spinner" /> Loading availability…</div>;
  return (
    <section className="page-section availability-page">
      <div className="page-heading"><div><span className="eyebrow">PROVIDER SETTINGS</span><h1>Your availability</h1><p>Choose the time slots customers can request.</p></div></div>
      <div className="availability-layout"><div className="panel availability-panel"><div className="section-heading"><div className="section-icon icon-calendar"><Clock3 size={19} /></div><div><h2>Daily time slots</h2><p>These repeat as your available times for each date.</p></div></div><div className="availability-slots">{TIME_SLOTS.map((slot) => <button key={slot} className={`availability-slot ${slots.includes(slot) ? 'availability-selected' : ''}`} onClick={() => toggle(slot)}><span className="slot-check">{slots.includes(slot) && <Check size={14} />}</span><Clock3 size={17} /><strong>{slot}</strong><small>{slot === '09:00' ? 'Morning' : slot === '11:00' ? 'Late morning' : slot === '14:00' ? 'Afternoon' : 'Late afternoon'}</small></button>)}</div><div className="availability-footer"><span>{slots.length} of {TIME_SLOTS.length} slots available</span><button className="button button-primary" onClick={save} disabled={saving}>{saving ? 'Saving…' : 'Save availability'}<Check size={16} /></button></div></div>
        <aside className="availability-info"><div className="aside-icon"><ShieldCheck size={19} /></div><h3>Keep your calendar accurate</h3><p>Customers only see time slots you have enabled. Once a customer books a slot, it is hidden from other customers to prevent double booking.</p><div className="provider-profile-mini"><div className="profile-mini-avatar">{provider?.business_name?.charAt(0) || 'H'}</div><div><strong>{provider?.business_name}</strong><small>{serviceLabel(provider?.service)} · {provider?.area}</small></div></div></aside></div>
    </section>
  );
}

function App() {
  const [session, setSession] = useState(() => {
    const token = localStorage.getItem('havrs_token');
    const user = localStorage.getItem('havrs_user');
    return token && user ? { token, user: JSON.parse(user) } : null;
  });
  const [active, setActive] = useState(() => localStorage.getItem('havrs_user') && JSON.parse(localStorage.getItem('havrs_user')).role === 'provider' ? 'jobs' : 'find');
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (!session?.token) return;
    api.get('/auth/me').then((response) => {
      setSession((current) => ({ ...current, user: response.data.user }));
      localStorage.setItem('havrs_user', JSON.stringify(response.data.user));
    }).catch(() => logout());
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(timer);
  }, [toast]);

  const notify = (message, type = 'success') => setToast({ message, type });
  const onAuth = (data) => {
    localStorage.setItem('havrs_token', data.token);
    localStorage.setItem('havrs_user', JSON.stringify(data.user));
    setSession(data);
    setActive(data.user.role === 'provider' ? 'jobs' : 'find');
  };
  function logout() {
    localStorage.removeItem('havrs_token'); localStorage.removeItem('havrs_user'); setSession(null); setToast(null);
  }

  if (!session?.token || !session?.user) return <AuthScreen onAuth={onAuth} />;
  const user = session.user;
  return (
    <div className="app-shell">
      <Header user={user} active={active} onNavigate={setActive} onLogout={logout} />
      <main className="main-content">
        {user.role === 'customer' && active === 'find' && <CustomerFind user={user} onToast={notify} onOpenBookings={() => setActive('bookings')} />}
        {user.role === 'customer' && active === 'bookings' && <CustomerBookings onToast={notify} />}
        {user.role === 'provider' && active === 'jobs' && <ProviderJobs onToast={notify} />}
        {user.role === 'provider' && active === 'availability' && <ProviderAvailability onToast={notify} />}
      </main>
      <footer className="app-footer"><span>HAVRS Home Services</span><span>Find the right help, right at home.</span></footer>
      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

export default App;
