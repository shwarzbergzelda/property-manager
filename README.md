# 🏠 PropManager — Full Stack Property Management System

A full stack web application built for real estate companies to manage properties, tenants, maintenance requests, inspections, work orders, and tenant communications — all in one place.

---

## 🌐 Live Application

**Frontend:** [https://your-netlify-url.netlify.app](https://your-netlify-url.netlify.app)  
**Backend API:** [https://your-render-url.onrender.com](https://your-render-url.onrender.com)

> Replace the above URLs with your actual deployed URLs.

---

## 📋 Project Overview

PropManager is a production-ready property management platform designed for real estate professionals. It allows property managers to:

- **Manage properties** — add, edit, search, and track the status of every property in their portfolio
- **Manage tenants** — move tenants in and out, give notice, start evictions, and maintain full tenant history
- **Handle maintenance requests** — submit, prioritize, and track work requests from open to completed
- **Schedule inspections** — view upcoming inspections on an interactive calendar and manage inspection status
- **Create work orders** — generate work orders linked to inspections or maintenance requests and assign them to contractors
- **Contact tenants** — send emails directly from the app with a full message history log

---

## 🛠 Technologies Used

### Frontend
| Technology | Purpose |
|---|---|
| React | UI framework |
| React Router DOM | Client-side page routing |
| Axios | HTTP requests to the backend API |
| React Calendar | Interactive calendar for inspections |
| date-fns | Date formatting utilities |
| CSS Custom Properties | Theming and global design system |

### Backend
| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express | Web server and API routing |
| PostgreSQL | Relational database |
| pg (node-postgres) | PostgreSQL client for Node |
| Nodemailer | Sending emails to tenants via Gmail |
| dotenv | Environment variable management |
| bcryptjs | Password hashing |
| jsonwebtoken | JWT authentication (ready for auth expansion) |
| nodemon | Auto-restarting dev server |

### Deployment
| Service | Purpose |
|---|---|
| Render | Backend API hosting + PostgreSQL database |
| Netlify | Frontend hosting with automatic GitHub deploys |
| GitHub | Version control and CI/CD trigger |

---

## 🗄 Database Schema

The application uses 7 PostgreSQL tables:

- **users** — staff accounts for accessing the system
- **properties** — all property records with address, type, rent, and status
- **tenants** — tenant records linked to properties with lease dates and status
- **maintenance_requests** — work requests submitted per property with priority and status
- **inspections** — scheduled property inspections with date/time and inspector
- **work_orders** — actionable work items linked to inspections or maintenance requests
- **contact_log** — full audit trail of every email sent to a tenant

---

## 🚀 Installation & Setup

### Prerequisites
- Node.js v18+
- PostgreSQL v14+
- Git
- A Gmail account with an App Password (for email sending)

### 1. Clone the repository

```bash
git clone https://github.com/shwarzbergzelda/property-manager.git
cd property-manager
```

### 2. Set up the backend

```bash
cd server
npm install
```

Create a `.env` file inside the `server/` folder:

```
PORT=5001
DATABASE_URL=postgresql://localhost:5432/property_manager
JWT_SECRET=your_secret_key_here
EMAIL_USER=yourgmail@gmail.com
EMAIL_PASS=your_16_char_app_password
```

### 3. Set up the database

Open PostgreSQL and run:

```bash
psql postgres
```

```sql
CREATE DATABASE property_manager;
\c property_manager
```

Then paste and run the full schema from `server/db/schema.sql` (or from the setup instructions in the project docs).

### 4. Start the backend server

```bash
npm run dev
```

The API will be running at `http://localhost:5001`

### 5. Set up the frontend

```bash
cd ../client
npm install
```

Create a `.env` file inside the `client/` folder:

```
REACT_APP_API_URL=http://localhost:5001/api
```

### 6. Start the frontend

```bash
npm start
```

The app will open at `http://localhost:3000`

---

## 📁 Project Structure

```
property-manager/
├── server/
│   ├── index.js              # Express server entry point
│   ├── db/
│   │   └── index.js          # PostgreSQL connection pool
│   └── routes/
│       ├── properties.js     # Property CRUD + search
│       ├── tenants.js        # Tenant management + status actions
│       ├── maintenance.js    # Maintenance requests
│       ├── inspections.js    # Inspection scheduling
│       ├── workorders.js     # Work order management
│       └── contact.js        # Email sending + contact log
└── client/
    ├── public/
    │   └── _redirects        # Netlify SPA routing fix
    └── src/
        ├── api/
        │   └── axios.js      # Central API config
        ├── pages/
        │   ├── Properties.js
        │   ├── Tenants.js
        │   ├── Maintenance.js
        │   ├── Inspections.js
        │   ├── WorkOrders.js
        │   └── Contact.js
        ├── App.js            # Routing + sidebar layout
        ├── App.css           # Sidebar styles
        └── index.css         # Global design system
```

---

## 🔌 API Endpoints

### Properties
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/properties` | Get all properties (supports `?search=`) |
| GET | `/api/properties/:id` | Get a single property |
| POST | `/api/properties` | Create a property |
| PUT | `/api/properties/:id` | Update a property |
| DELETE | `/api/properties/:id` | Delete a property |

### Tenants
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/tenants` | Get all tenants (supports `?search=&status=`) |
| POST | `/api/tenants/move-in` | Move in a new tenant |
| PUT | `/api/tenants/:id` | Update tenant info |
| PATCH | `/api/tenants/:id/notice` | Give notice with move-out date |
| PATCH | `/api/tenants/:id/evict` | Start eviction process |
| PATCH | `/api/tenants/:id/move-out` | Complete move-out |
| DELETE | `/api/tenants/:id` | Delete tenant record |

### Maintenance, Inspections, Work Orders, Contact
All follow the same RESTful pattern with GET, POST, PUT, PATCH (status), and DELETE endpoints.

---

## 🚢 Deployment

### Backend (Render)
1. Create a PostgreSQL database on Render (free tier)
2. Run the schema SQL against the Render database using the External Database URL
3. Create a Web Service on Render pointing to the `server/` directory
4. Set all environment variables in the Render dashboard
5. Deploy — Render auto-deploys on every push to `main`

### Frontend (Netlify)
1. Set `REACT_APP_API_URL` to your Render backend URL
2. Ensure `client/public/_redirects` contains `/*    /index.html   200`
3. Connect your GitHub repo to Netlify
4. Set Base Directory to `client`, Build Command to `npm run build`, Publish Directory to `client/build`
5. Deploy — Netlify auto-deploys on every push to `main`

---

## 👤 Team

| Name | Role |
|---|---|
| Zelda Shwarzberg | Full Stack Developer |

---

## 📝 Process & Notes

### What I built
This project was built entirely from scratch over a single focused session, starting with database design and working up through the backend API to the React frontend and finally deployment. Every piece was written by hand with a clear understanding of how it works.

### What I learned
- **PostgreSQL transactions** — using `BEGIN`, `COMMIT`, and `ROLLBACK` to keep related database operations atomic, particularly for move-in and move-out flows that update both the tenant and the property at the same time
- **Dynamic query building** — constructing SQL queries with optional WHERE clauses and parameterized inputs to support search and filtering without SQL injection risk
- **React state management patterns** — using `useCallback` to stabilize fetch functions as `useEffect` dependencies, and deriving UI state from existing state rather than storing redundant values
- **Deployment configuration** — wiring together a Render backend, Render PostgreSQL database, and Netlify frontend with proper environment variables and CORS configuration
- **Nodemailer with Gmail** — configuring App Passwords for secure email sending without exposing real credentials

### AI Tools Used
This project was built with the assistance of **Claude (Anthropic)**, which provided:
- Step-by-step guidance on project architecture and folder structure
- All backend route code with detailed explanations of every pattern used
- All frontend React component code with explanations of hooks, state management, and UI patterns
- Debugging help when issues arose (ESLint errors on Netlify, race conditions in React effects, database connection issues)
- Deployment walkthrough for both Render and Netlify

The AI acted as a senior developer pair programmer — explaining every decision, not just providing code. This approach meant understanding was built alongside the application itself.

---

## 🔮 Future Improvements

- [ ] JWT authentication and login page to protect the application
- [ ] Dashboard with portfolio statistics and KPIs
- [ ] Rent payment tracking with overdue flagging
- [ ] File/photo uploads for maintenance requests and inspections
- [ ] SMS notifications via Twilio
- [ ] Tenant portal so tenants can submit their own maintenance requests
- [ ] PDF generation for leases and work orders
- [ ] Multi-user roles (admin vs staff vs read-only)

---

## 📄 License

MIT License — free to use and modify.
