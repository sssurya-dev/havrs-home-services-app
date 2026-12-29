import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, initializeDatabase } from './db.js';
import { createToken, requireAuth, requireRole } from './auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 5000);
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';
const SERVICES = ['plumber', 'electrician', 'carpenter', 'cleaner', 'painter'];
const SERVICE_LABELS = {
  plumber: 'Plumber', electrician: 'Electrician', carpenter: 'Carpenter', cleaner: 'Cleaner', painter: 'Painter'
};
const STANDARD_SLOTS = ['09:00', '11:00', '14:00', '16:00'];

const uploadsDir = path.resolve(__dirname, '../uploads');
fs.mkdirSync(uploadsDir, { recursive: true });
const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, uploadsDir),
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase() || '.jpg';
    callback(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.mimetype)) return callback(new Error('Upload a JPG, PNG or WEBP image.'), false);
    callback(null, true);
  }
});

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '1mb' }));
app.use('/uploads', express.static(uploadsDir));

initializeDatabase();

function safeUser(user) {
  return { id: user.id, name: user.name, email: user.email, role: user.role, area: user.area };
}

function getProviderForUser(userId) {
  return db.prepare('SELECT * FROM providers WHERE user_id = ?').get(userId);
}

function emergencyFor(text) {
  // This check intentionally runs in the Node API before the FastAPI model is called.
  const match = String(text || '').match(/\b(gas|fire|shock)\b/i);
  if (!match) return null;
  const keyword = match[1].toLowerCase();
  if (keyword === 'gas') {
    return 'EMERGENCY: Leave the area immediately. Do not operate electrical switches or use flames. From a safe location, contact local emergency services or your gas provider. Do not book a routine visit.';
  }
  if (keyword === 'fire') {
    return 'EMERGENCY: Evacuate and move to a safe location. Contact local fire and emergency services. Do not attempt to handle a spreading fire or use this app to request emergency response.';
  }
  return 'EMERGENCY: Do not touch the person or exposed electrical source. Isolate power only if it is safe to do so, move to safety and contact local emergency services immediately.';
}

async function callAiService(text) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(`${AI_SERVICE_URL}/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: controller.signal
    });
    if (!response.ok) throw new Error(`AI service returned ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

function bookingRowsForCustomer(userId) {
  return db.prepare(`
    SELECT b.id, b.slot_start, b.status, b.rating, b.review, b.created_at,
           p.id AS provider_id, p.business_name, p.service, p.area AS provider_area,
           p.price, p.rating AS provider_rating,
           u.name AS provider_contact_name,
           pr.description AS problem_description, pr.urgency
    FROM bookings b
    JOIN providers p ON p.id = b.provider_id
    JOIN users u ON u.id = p.user_id
    JOIN problems pr ON pr.id = b.problem_id
    WHERE b.customer_id = ?
    ORDER BY b.slot_start DESC
  `).all(userId);
}

function bookingRowsForProvider(providerId) {
  return db.prepare(`
    SELECT b.id, b.slot_start, b.status, b.rating, b.review, b.created_at,
           p.business_name, p.service, p.area AS provider_area,
           c.id AS customer_id, c.name AS customer_name, c.email AS customer_email, c.area AS customer_area,
           pr.description AS problem_description, pr.urgency, pr.safety_tip, pr.photo_path
    FROM bookings b
    JOIN providers p ON p.id = b.provider_id
    JOIN users c ON c.id = b.customer_id
    JOIN problems pr ON pr.id = b.problem_id
    WHERE b.provider_id = ?
    ORDER BY b.slot_start ASC
  `).all(providerId);
}

app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'HAVRS API' }));

// Authentication
app.post('/api/auth/register', (req, res) => {
  const { name, email, password, role = 'customer', area = 'Peelamedu', service, price } = req.body || {};
  if (!name || !email || !password || password.length < 8) {
    return res.status(400).json({ message: 'Name, email and a password of at least 8 characters are required.' });
  }
  if (!['customer', 'provider'].includes(role)) return res.status(400).json({ message: 'Choose a valid account type.' });
  if (role === 'provider' && !SERVICES.includes(service)) {
    return res.status(400).json({ message: 'Service providers must choose one of the five supported services.' });
  }
  try {
    const passwordHash = bcrypt.hashSync(password, 10);
    const result = db.prepare(`INSERT INTO users (name, email, password_hash, role, area) VALUES (?, ?, ?, ?, ?)`)
      .run(name.trim(), email.trim().toLowerCase(), passwordHash, role, area.trim());
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
    if (role === 'provider') {
      db.prepare(`INSERT INTO providers (user_id, business_name, service, area, price, description, availability_json)
        VALUES (?, ?, ?, ?, ?, ?, ?)`)
        .run(user.id, name.trim(), service, area.trim(), Math.max(100, Number(price) || 300), 'Local home service professional.', JSON.stringify(STANDARD_SLOTS));
    }
    return res.status(201).json({ token: createToken(user), user: safeUser(user) });
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) return res.status(409).json({ message: 'An account with this email already exists.' });
    return res.status(500).json({ message: 'Could not create your account.' });
  }
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ message: 'Enter your email and password.' });
  const user = db.prepare('SELECT * FROM users WHERE email = ? COLLATE NOCASE').get(email.trim());
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ message: 'Email or password is incorrect.' });
  }
  return res.json({ token: createToken(user), user: safeUser(user) });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!user) return res.status(404).json({ message: 'Account not found.' });
  res.json({ user: safeUser(user) });
});

// Provider search and profiles
app.get('/api/providers', requireAuth, (req, res) => {
  const { service, area } = req.query;
  if (service && !SERVICES.includes(String(service))) return res.status(400).json({ message: 'Invalid service type.' });
  let rows = db.prepare(`
    SELECT p.id, p.business_name, p.service, p.area, p.price, p.rating, p.review_count, p.description,
           u.name AS contact_name
    FROM providers p JOIN users u ON u.id = p.user_id
    WHERE (? IS NULL OR p.service = ?)
    ORDER BY p.rating DESC, p.review_count DESC
  `).all(service || null, service || null);
  if (area && String(area).trim()) {
    const local = rows.filter((row) => row.area.toLowerCase() === String(area).trim().toLowerCase());
    if (local.length) rows = [...local, ...rows.filter((row) => !local.some((match) => match.id === row.id))];
  }
  res.json({ providers: rows });
});

app.get('/api/providers/:id', requireAuth, (req, res) => {
  const provider = db.prepare(`
    SELECT p.id, p.business_name, p.service, p.area, p.price, p.rating, p.review_count,
           p.description, p.availability_json, u.name AS contact_name
    FROM providers p JOIN users u ON u.id = p.user_id WHERE p.id = ?
  `).get(Number(req.params.id));
  if (!provider) return res.status(404).json({ message: 'Provider not found.' });
  const { availability_json, ...safeProvider } = provider;
  res.json({ provider: { ...safeProvider, availability: JSON.parse(availability_json) } });
});

app.get('/api/providers/:id/slots', requireAuth, (req, res) => {
  const provider = db.prepare('SELECT * FROM providers WHERE id = ?').get(Number(req.params.id));
  if (!provider) return res.status(404).json({ message: 'Provider not found.' });
  const date = String(req.query.date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ message: 'Choose a valid date.' });
  const configured = JSON.parse(provider.availability_json);
  const booked = new Set(db.prepare(`
    SELECT substr(slot_start, 12, 5) AS slot FROM bookings
    WHERE provider_id = ? AND substr(slot_start, 1, 10) = ?
      AND status IN ('pending', 'accepted', 'completed')
  `).all(provider.id, date).map((row) => row.slot));
  res.json({ slots: configured.filter((slot) => !booked.has(slot)) });
});

// AI problem finder
app.post('/api/problems/analyze', requireAuth, requireRole('customer'), upload.single('photo'), async (req, res) => {
  const description = String(req.body.description || '').trim();
  if (description.length < 8) return res.status(400).json({ message: 'Describe the problem in at least 8 characters.' });
  const emergencyMessage = emergencyFor(description);
  if (emergencyMessage) {
    if (req.file) fs.unlink(req.file.path, () => {});
    return res.json({ emergency: true, emergency_message: emergencyMessage, urgency: 'high' });
  }
  try {
    const ai = await callAiService(description);
    if (ai.emergency) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return res.json({ emergency: true, emergency_message: ai.emergency_message, urgency: 'high' });
    }
    if (!ai.service || !SERVICES.includes(ai.service)) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return res.json({
        needsClarification: true,
        analysis: ai,
        message: ai.follow_up_question || 'Please add more detail or select a service manually.'
      });
    }
    const result = db.prepare(`
      INSERT INTO problems (customer_id, description, photo_path, ai_service, urgency, reason, safety_tip, follow_up_question, confidence)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      req.user.id,
      description,
      req.file ? `/uploads/${req.file.filename}` : null,
      ai.service,
      ai.urgency,
      ai.reason,
      ai.safety_tip,
      ai.follow_up_question,
      ai.confidence || 0
    );
    return res.json({
      emergency: false,
      problemId: result.lastInsertRowid,
      analysis: { ...ai, service_label: SERVICE_LABELS[ai.service] }
    });
  } catch (error) {
    if (req.file) fs.unlink(req.file.path, () => {});
    console.error('AI service unavailable:', error.message);
    return res.json({
      aiUnavailable: true,
      message: 'The AI finder is temporarily unavailable. You can still continue by choosing a service manually.',
      manualServices: SERVICES.map((value) => ({ value, label: SERVICE_LABELS[value] }))
    });
  }
});

app.post('/api/problems/manual', requireAuth, requireRole('customer'), upload.single('photo'), (req, res) => {
  const description = String(req.body.description || '').trim();
  const service = String(req.body.service || '');
  if (description.length < 8) {
    if (req.file) fs.unlink(req.file.path, () => {});
    return res.status(400).json({ message: 'Describe the problem in at least 8 characters.' });
  }
  const emergencyMessage = emergencyFor(description);
  if (emergencyMessage) {
    if (req.file) fs.unlink(req.file.path, () => {});
    return res.json({ emergency: true, emergency_message: emergencyMessage, urgency: 'high' });
  }
  if (!SERVICES.includes(service)) {
    if (req.file) fs.unlink(req.file.path, () => {});
    return res.status(400).json({ message: 'Choose one of the available services.' });
  }
  const result = db.prepare(`
    INSERT INTO problems (customer_id, description, photo_path, ai_service, urgency, reason, safety_tip, confidence)
    VALUES (?, ?, ?, ?, 'medium', 'Service selected manually by the customer.', 'Avoid using damaged fittings or equipment until a qualified professional checks the issue.', 0)
  `).run(req.user.id, description, req.file ? `/uploads/${req.file.filename}` : null, service);
  res.status(201).json({
    problemId: result.lastInsertRowid,
    analysis: {
      service,
      service_label: SERVICE_LABELS[service],
      urgency: 'medium',
      reason: 'Service selected manually by the customer.',
      safety_tip: 'Avoid using damaged fittings or equipment until a qualified professional checks the issue.',
      confidence: 0,
      manual: true
    }
  });
});

// Booking operations
app.post('/api/bookings', requireAuth, requireRole('customer'), (req, res) => {
  const { providerId, problemId, date, time } = req.body || {};
  const provider = db.prepare('SELECT * FROM providers WHERE id = ?').get(Number(providerId));
  const problem = db.prepare('SELECT * FROM problems WHERE id = ? AND customer_id = ?').get(Number(problemId), req.user.id);
  if (!provider || !problem) return res.status(404).json({ message: 'Provider or problem not found.' });
  if (provider.service !== problem.ai_service) return res.status(400).json({ message: 'Choose a provider who matches the suggested service.' });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date)) || !/^\d{2}:\d{2}$/.test(String(time))) {
    return res.status(400).json({ message: 'Choose a valid date and time.' });
  }
  const allowedSlots = JSON.parse(provider.availability_json);
  if (!allowedSlots.includes(time)) return res.status(400).json({ message: 'That time is not in this provider’s availability.' });
  const slotStart = `${date}T${time}`;
  if (new Date(`${date}T${time}:00`).getTime() < Date.now()) {
    return res.status(400).json({ message: 'Choose a future date and time.' });
  }
  try {
    const insert = db.transaction(() => db.prepare(`
      INSERT INTO bookings (customer_id, provider_id, problem_id, slot_start, status)
      VALUES (?, ?, ?, ?, 'pending')
    `).run(req.user.id, provider.id, problem.id, slotStart));
    const result = insert();
    return res.status(201).json({ bookingId: result.lastInsertRowid, message: 'Your booking request has been sent.' });
  } catch (error) {
    if (String(error.message).includes('UNIQUE')) {
      return res.status(409).json({ message: 'That time was just booked. Please choose another available slot.' });
    }
    console.error('Booking failed:', error);
    return res.status(500).json({ message: 'Could not create the booking. Please try another slot.' });
  }
});

app.get('/api/bookings/mine', requireAuth, (req, res) => {
  if (req.user.role === 'customer') return res.json({ bookings: bookingRowsForCustomer(req.user.id) });
  const provider = getProviderForUser(req.user.id);
  if (!provider) return res.status(404).json({ message: 'Provider profile not found.' });
  return res.json({ bookings: bookingRowsForProvider(provider.id) });
});

app.patch('/api/bookings/:id/status', requireAuth, requireRole('provider'), (req, res) => {
  const { status } = req.body || {};
  if (!['accepted', 'rejected', 'completed'].includes(status)) {
    return res.status(400).json({ message: 'Choose a valid booking status.' });
  }
  const provider = getProviderForUser(req.user.id);
  if (!provider) return res.status(404).json({ message: 'Provider profile not found.' });
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ? AND provider_id = ?').get(Number(req.params.id), provider.id);
  if (!booking) return res.status(404).json({ message: 'This job does not belong to your account.' });
  const allowed = (booking.status === 'pending' && ['accepted', 'rejected'].includes(status)) ||
    (booking.status === 'accepted' && status === 'completed');
  if (!allowed) return res.status(400).json({ message: `A ${booking.status} booking cannot be changed to ${status}.` });
  db.prepare('UPDATE bookings SET status = ? WHERE id = ?').run(status, booking.id);
  res.json({ message: `Booking ${status}.` });
});

app.patch('/api/bookings/:id/rating', requireAuth, requireRole('customer'), (req, res) => {
  const rating = Number(req.body?.rating);
  const review = String(req.body?.review || '').trim().slice(0, 500);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ message: 'Choose a rating from 1 to 5.' });
  }
  const booking = db.prepare('SELECT * FROM bookings WHERE id = ? AND customer_id = ?').get(Number(req.params.id), req.user.id);
  if (!booking) return res.status(404).json({ message: 'Booking not found.' });
  if (booking.status !== 'completed') return res.status(400).json({ message: 'You can rate a booking only after the job is completed.' });
  if (booking.rating !== null) return res.status(409).json({ message: 'You have already rated this booking.' });
  const provider = db.prepare('SELECT * FROM providers WHERE id = ?').get(booking.provider_id);
  const newCount = provider.review_count + 1;
  const newRating = ((provider.rating * provider.review_count) + rating) / newCount;
  const update = db.transaction(() => {
    db.prepare('UPDATE bookings SET rating = ?, review = ? WHERE id = ?').run(rating, review || null, booking.id);
    db.prepare('UPDATE providers SET rating = ?, review_count = ? WHERE id = ?').run(Number(newRating.toFixed(2)), newCount, provider.id);
  });
  update();
  res.json({ message: 'Thanks for rating your service professional.' });
});

// Provider profile and availability
app.get('/api/provider/me', requireAuth, requireRole('provider'), (req, res) => {
  const provider = getProviderForUser(req.user.id);
  if (!provider) return res.status(404).json({ message: 'Provider profile not found.' });
  res.json({ provider: { ...provider, availability: JSON.parse(provider.availability_json) } });
});

app.patch('/api/provider/availability', requireAuth, requireRole('provider'), (req, res) => {
  const provider = getProviderForUser(req.user.id);
  if (!provider) return res.status(404).json({ message: 'Provider profile not found.' });
  const slots = Array.isArray(req.body?.slots) ? [...new Set(req.body.slots)] : [];
  if (slots.some((slot) => !STANDARD_SLOTS.includes(slot))) {
    return res.status(400).json({ message: 'One or more selected time slots are invalid.' });
  }
  db.prepare('UPDATE providers SET availability_json = ? WHERE id = ?').run(JSON.stringify(slots), provider.id);
  res.json({ message: 'Your available times have been updated.', availability: slots });
});

app.use((error, _req, res, _next) => {
  if (error instanceof multer.MulterError) {
    const message = error.code === 'LIMIT_FILE_SIZE' ? 'Image must be 5 MB or smaller.' : error.message;
    return res.status(400).json({ message });
  }
  if (error) {
    console.error(error);
    return res.status(400).json({ message: error.message || 'Request could not be processed.' });
  }
  return res.status(500).json({ message: 'Unexpected server error.' });
});

app.listen(PORT, () => {
  console.log(`HAVRS API is running at http://localhost:${PORT}`);
  console.log(`AI service target: ${AI_SERVICE_URL}`);
});
