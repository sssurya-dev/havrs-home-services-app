# HAVRS Home Services App with AI Problem Finder

**Internship project period:** 24 December 2026 – 7 January 2027  
**Team:** Surya S S (Leader), Ruhaan R, Sharan Pranav K

## 1. Project overview

The project is a demo home-services application for homeowners and tenants who may not know which professional to contact for a household issue. A customer describes the problem in plain language and the system suggests one of five services: plumber, electrician, carpenter, cleaner, or painter. The customer can review sample professionals, compare their service area, estimated visit price and rating, and request an available time slot.

The app also provides a provider workspace. A provider can see jobs assigned to their account, accept or reject a pending request, mark an accepted job as completed, and configure the time slots offered to customers.

## 2. What was built

- **Customer accounts:** Registration and sign-in with customer/provider roles.
- **Problem description:** Text input and optional photo upload.
- **AI Problem Finder:** A Python FastAPI service uses a TF-IDF text representation and Logistic Regression classifier to predict the most relevant home-service category. The API returns the predicted service, urgency, reason, safety tip, confidence and a follow-up question when the input is unclear.
- **Emergency-first check:** The Express backend checks the words `gas`, `fire` and `shock` before contacting the AI service. It displays an emergency warning instead of creating a routine booking.
- **Provider discovery:** Customers can view matching sample providers with area, estimated price and rating.
- **Booking:** Customers select a date and an available time. A database-level unique index prevents two active bookings for the same provider and time.
- **Provider job management:** Providers can accept, reject or complete only jobs assigned to their own account.
- **Ratings:** Customers can rate a job only after it has been completed. A booking can be rated once.
- **Manual fallback:** If the AI service is unavailable or cannot confidently select a service, customers can choose a service manually.

## 3. Technology and architecture

The frontend is built with React and Vite. It communicates with a Node.js/Express API. The Express API handles authentication, provider discovery, photo uploads, bookings, authorization and database operations. A separate Python/FastAPI service performs the text classification. SQLite is used so the application can be run locally without configuring a separate database server.

The text classifier is trained from the included training examples. The 50 sample evaluation problems are stored separately and evaluated by `ai-service/evaluate.py`.

## 4. AI sample evaluation

| Metric | Result |
|---|---:|
| Sample problems evaluated | 50 |
| Correct service matches | 50 |
| Accuracy on this sample set | 100.00% |

The evaluation set is a small, curated demonstration dataset. The result measures performance only on these 50 included examples and should not be treated as a real-world accuracy guarantee. The individual predictions, expected labels, confidence values and urgency values are available in `ai-service/evaluation_results.json`.

## 5. Team contribution

The internship brief names the team members but does not specify individual task assignments. Confirm and replace the entries below with the actual work completed by each member before submitting this report.

| Team member | Contribution (confirm before submission) |
|---|---|
| Surya S S (Leader) | Confirm and record the work actually completed. |
| Ruhaan R | Confirm and record the work actually completed. |
| Sharan Pranav K | Confirm and record the work actually completed. |

## 6. Current limitations and future work

- The provider directory contains sample profiles, not real service professionals.
- The AI model is a small text classifier trained on a limited example set. More varied, independently labelled household problem descriptions are required before real deployment.
- The uploaded photo is stored and shown to the provider; image understanding is not implemented.
- The demo does not include payment processing, live location, phone calls or real provider verification.
- The current emergency keyword screen is deliberately broad to satisfy the brief. It should be reviewed and expanded with domain experts before use beyond a demo.
- The app is intended for local development and demonstration. Production deployment would require stronger operational security, privacy controls, monitoring, backups and provider verification.

## 7. Submission checklist

- [ ] Add the final GitHub repository link.
- [ ] Confirm each team member's actual contribution.
- [ ] Capture screenshots of the customer, AI result, providers, booking, provider jobs and availability screens.
- [ ] Record a 3–5 minute demo video showing all required flows.
- [ ] Re-run the 50-problem evaluation and include the generated result file.
