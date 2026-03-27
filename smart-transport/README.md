# Smart Transport System

A comprehensive Transport Management System (TMS) for Siam Logistics built with Node.js, Express, SQLite, React, and Vite.

## Features

- **Order Management**: Full lifecycle from intake to delivery
- **Fleet Management**: Vehicle tracking, maintenance, and utilization
- **Driver Management**: Performance scoring and assignment
- **Route Optimization**: AI-powered stop sequencing using nearest neighbor algorithm
- **Real-time Tracking**: GPS position logging and monitoring
- **Analytics Dashboard**: KPIs, trends, and insights
- **Carbon Tracking**: Emissions calculation and sustainability reporting
- **Natural Language Q&A**: Query data conversationally
- **CSV Import/Export**: Bulk data operations

## Tech Stack

### Backend
- Node.js 18+
- Express.js 4.18.2
- better-sqlite3 (embedded database)
- JWT authentication
- bcryptjs for password hashing
- multer for file uploads

### Frontend
- React 18.2.0
- Vite 5.0.12
- Tailwind CSS 3.4.1
- React Router 6.21.3
- Leaflet + React-Leaflet (maps)
- Recharts 2.12.0 (charts)
- Lucide React (icons)

## Getting Started

### Prerequisites

- Node.js 18 or higher
- npm or yarn

### Installation

1. **Install backend dependencies:**
```bash
cd backend
npm install
```

2. **Install frontend dependencies:**
```bash
cd frontend
npm install
```

3. **Configure environment:**
```bash
# Create .env file in project root
cp .env.example .env
```

4. **Initialize database:**
The database is automatically initialized when the backend starts.

### Running the Application

1. **Start the backend:**
```bash
cd backend
npm run dev
```
The API will be available at `http://localhost:3001`

2. **Start the frontend (in a new terminal):**
```bash
cd frontend
npm run dev
```
The frontend will be available at `http://localhost:5173`

### Default Login

- **Username:** `admin`
- **Password:** `admin123`

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Current user
- `PUT /api/auth/password` - Change password

### Core Entities
- `/api/orders` - Order CRUD + status updates
- `/api/vehicles` - Vehicle CRUD + maintenance
- `/api/drivers` - Driver CRUD + scoring
- `/api/routes` - Route CRUD + optimization
- `/api/deliveries` - Delivery CRUD + GPS tracking

### Analytics
- `/api/analytics/dashboard` - KPI dashboard
- `/api/analytics/trends` - Time-series data
- `/api/analytics/top-performers` - Rankings

### Intelligence
- `/api/ai/query` - Natural language Q&A
- `/api/ai/optimize-route` - Route optimization

### Sustainability
- `/api/carbon/summary` - Emissions overview
- `/api/carbon/calculate` - Calculate emissions
- `/api/carbon/roi` - ROI analysis

## Project Structure

```
smart-transport/
├── backend/
│   ├── src/
│   │   ├── config/       # Database configuration
│   │   ├── middleware/   # Auth middleware
│   │   ├── routes/       # API routes
│   │   ├── utils/        # Utilities (CSV validator)
│   │   └── index.js      # Entry point
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── context/      # Auth context
│   │   ├── layouts/      # Dashboard layout
│   │   ├── pages/        # Page components
│   │   ├── services/     # API services
│   │   └── App.jsx       # Root component
│   └── package.json
├── database/
│   └── schema.sql        # Database schema
├── templates/            # CSV templates
└── .env                  # Environment configuration
```

## Business Goals

| Goal | Baseline | Target |
|------|----------|--------|
| On-Time Delivery | 85% | 95% |
| Cost Reduction | - | 15% |
| Carbon Footprint | - | 20% |
| Process Automation | 0 | 3+ |

## License

MIT
