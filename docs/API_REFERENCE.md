# API reference

Base URL: `http://localhost:5000/api`

Protected routes require `Authorization: Bearer <JWT>`.

| Method | Route | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Register customer or provider |
| POST | `/auth/login` | Public | Sign in |
| GET | `/auth/me` | Any signed-in user | Read current account |
| GET | `/providers?service=plumber&area=Peelamedu` | Any signed-in user | Search providers |
| GET | `/providers/:id` | Any signed-in user | Read provider profile |
| GET | `/providers/:id/slots?date=YYYY-MM-DD` | Any signed-in user | Read unbooked slots |
| POST | `/problems/analyze` | Customer | Run emergency pre-check and AI analysis; accepts multipart form data |
| POST | `/problems/manual` | Customer | Save a manually selected service when needed |
| POST | `/bookings` | Customer | Create a booking request |
| GET | `/bookings/mine` | Customer/provider | Read own bookings or own provider jobs |
| PATCH | `/bookings/:id/status` | Provider | Accept, reject or complete an owned job |
| PATCH | `/bookings/:id/rating` | Customer | Rate an owned completed booking |
| GET | `/provider/me` | Provider | Read provider profile and availability |
| PATCH | `/provider/availability` | Provider | Update daily time slots |

AI service:

- `GET http://127.0.0.1:8000/health`
- `POST http://127.0.0.1:8000/analyze` with JSON body `{ "text": "..." }`
- `GET http://127.0.0.1:8000/docs`
