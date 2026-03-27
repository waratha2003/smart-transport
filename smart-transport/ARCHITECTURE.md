# Smart Transport System - System Architecture Document

**Project:** Smart Transport System for Siam Logistics
**Version:** 1.0.0
**Date:** 2026-03-27
**Status:** Production-Ready Design

---

## Executive Summary

This document defines the complete system architecture for a production-ready Transport Management System (TMS) designed to achieve:

| Business Goal | Baseline | Target | Measurement |
|---------------|----------|--------|-------------|
| On-Time Delivery (OTD) | 85% | 95% | `deliveries.actual_duration <= estimated_duration` |
| Cost Reduction | - | 15% | `cost_per_delivery` month-over-month |
| Carbon Footprint | - | 20% | `co2_emissions_kg` with reduction tracking |
| Process Automation | 0 | 3+ | Route optimization, delay prediction, auto-dispatch |

---

## 1. System Architecture Overview

### 1.1 High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           SMART TRANSPORT SYSTEM                             │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────┐              │
│  │  Admin   │    │Dispatcher│    │  Driver  │    │ Analyst  │   Roles      │
│  └────┬─────┘    └────┬─────┘    └────┬─────┘    └────┬─────┘              │
│       │               │               │               │                     │
│       └───────────────┴───────────────┴───────────────┘                     │
│                               │                                             │
│                               ▼                                             │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │                         PRESENTATION LAYER                            │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  │  │
│  │  │   React     │  │   Leaflet   │  │  Recharts   │  │  Tailwind   │  │  │
│  │  │   SPA       │  │    Maps     │  │   Charts    │  │      CSS    │  │  │
│  │  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘  │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│                               │                                             │
│                               ▼                                             │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │                          API GATEWAY LAYER                            │  │
│  │                    Express.js + Middleware                           │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  │  │
│  │  │  CORS       │  │  Helmet     │  │   JWT Auth  │  │  Rate Limit │  │  │
│  │  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘  │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│                               │                                             │
│                               ▼                                             │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │                         BUSINESS LOGIC LAYER                          │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  │  │
│  │  │   Orders    │  │ Deliveries  │  │   Routes    │  │   Fleet     │  │  │
│  │  │   Service   │  │   Service   │  │   Service   │  │   Service   │  │  │
│  │  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘  │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  │  │
│  │  │   Drivers   │  │ Analytics   │  │   Carbon    │  │     AI      │  │  │
│  │  │   Service   │  │   Service   │  │   Service   │  │   Service   │  │  │
│  │  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘  │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│                               │                                             │
│                               ▼                                             │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │                          DATA ACCESS LAYER                            │  │
│  │                    better-sqlite3 + ORM Patterns                     │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│                               │                                             │
│                               ▼                                             │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │                           DATA LAYER                                  │  │
│  │                    SQLite Database (WAL Mode)                         │  │
│  │              17 Tables | Indexes | Foreign Keys                       │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│                                                                              │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │                      EXTERNAL INTEGRATIONS                            │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  │  │
│  │  │    CSV      │  │   GPS/IoT   │  │  Weather    │  │  Maps API   │  │  │
│  │  │   Upload    │  │  Tracking   │  │    API      │  │  (Optional) │  │  │
│  │  └─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘  │  │
│  └──────────────────────────────────────────────────────────────────────┘  │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 1.2 Technology Stack

| Layer | Technology | Version | Rationale |
|-------|------------|---------|-----------|
| **Frontend** | React | 18.2.0 | Component-based, large ecosystem |
| | Vite | 5.0.12 | Fast HMR, optimized builds |
| | Tailwind CSS | 3.4.1 | Utility-first, consistent design |
| | React Router | 6.21.3 | Client-side routing |
| | Leaflet + React-Leaflet | 1.9.4 / 4.2.1 | Open-source mapping |
| | Recharts | 2.12.0 | Declarative charts |
| | Lucide React | 0.312.0 | Consistent iconography |
| **Backend** | Node.js | 18+ | Async I/O, large ecosystem |
| | Express.js | 4.18.2 | Minimal, flexible, mature |
| | better-sqlite3 | 9.4.3 | Fast, embedded, no server needed |
| | JWT | 9.0.2 | Stateless authentication |
| | bcryptjs | 2.4.3 | Password hashing |
| | express-validator | 7.0.1 | Input validation |
| | multer | 1.4.5-lts.1 | File upload (CSV) |
| | helmet | 7.1.0 | Security headers |
| **Database** | SQLite | 3.x | Embedded, zero-config, WAL mode |
| **AI/ML** | Rule-based + SQL | - | Pattern matching, statistical analysis |
| **Deployment** | PM2 / Docker | - | Process management, containerization |

---

## 2. Database Schema

### 2.1 Entity Relationship Overview

```
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│     USERS       │       │ DISTRIBUTION    │       │   CUSTOMERS     │
│─────────────────│       │    CENTERS      │       │─────────────────│
│ id (PK)         │       │─────────────────│       │ id (PK)         │
│ username        │       │ id (PK)         │       │ customer_code   │
│ email           │       │ code            │       │ name            │
│ password_hash   │       │ name            │       │ contact_person  │
│ role            │       │ latitude        │       │ email           │
│ is_active       │       │ longitude       │       │ address         │
└────────┬────────┘       │ capacity_*      │       │ latitude        │
         │                └────────┬────────┘       │ longitude       │
         │                         │                 └─────────────────┘
         │                         │
         │                ┌────────┴────────┐
         │                │                 │
         ▼                ▼                 ▼
┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐
│    DRIVERS      │  │    VEHICLES     │  │     ORDERS      │
│─────────────────│  │─────────────────│  │─────────────────│
│ id (PK)         │  │ id (PK)         │  │ id (PK)         │
│ employee_id     │  │ vehicle_code    │  │ order_number    │
│ user_id (FK)    │  │ plate_number    │  │ customer_id(FK) │
│ first_name      │  │ vehicle_type    │  │ origin_dc_id(FK)│
│ last_name       │  │ capacity_*      │  │ destination_*   │
│ license_number  │  │ fuel_type       │  │ order_type      │
│ safety_score    │  │ status          │  │ status          │
│ current_vehicle │  │ current_dc_id   │  │ total_weight    │
│ current_dc_id   │  │ total_distance  │  │ total_volume    │
└─────────────────┘  └────────┬────────┘  └────────┬────────┘
                              │                     │
                              │                     │
                    ┌─────────┴────────────────────┘
                    │
                    ▼
          ┌─────────────────┐
          │   DELIVERIES    │
          │─────────────────│
          │ id (PK)         │
          │ delivery_code   │
          │ order_id (FK)   │
          │ route_id (FK)   │
          │ vehicle_id (FK) │
          │ driver_id (FK)  │
          │ status          │
          │ scheduled_date  │
          │ actual_*        │
          │ delay_minutes   │
          │ fuel_consumed   │
          │ cost            │
          └────────┬────────┘
                   │
         ┌─────────┼─────────┐
         │         │         │
         ▼         ▼         ▼
┌─────────────┐ ┌───────────┐ ┌─────────────────┐
│   ROUTES    │ │  GPS_LOGS │ │ CARBON_EMISSIONS│
│─────────────│ │───────────│ │─────────────────│
│ id (PK)     │ │ id (PK)   │ │ id (PK)         │
│ route_code  │ │ delivery_ │ │ delivery_id(FK) │
│ name        │ │   id (FK) │ │ vehicle_id (FK) │
│ origin_dc   │ │ vehicle_  │ │ date            │
│ destination │ │   id (FK) │ │ distance_km     │
│ waypoints   │ │ latitude  │ │ co2_emissions   │
│ distance_km │ │ longitude │ │ emission_factor │
│ duration    │ │ timestamp │ │ reduction_%     │
└─────────────┘ └───────────┘ └─────────────────┘

Additional Tables:
- order_items (order line items)
- fuel_logs (vehicle refueling)
- returns (reverse logistics)
- alerts (notifications)
- kpi_metrics (cached metrics)
- maintenance_records (vehicle service)
- audit_logs (change tracking)
- ai_query_logs (AI Q&A history)
```

### 2.2 Key Table Specifications

See `database/schema.sql` for complete DDL. Key design decisions:

| Design Choice | Rationale |
|---------------|-----------|
| SQLite with WAL mode | Embedded, zero-config, concurrent reads |
| Foreign keys enforced | Data integrity |
| CHECK constraints | Valid status transitions |
| Indexed foreign keys | Query performance |
| `created_at`/`updated_at` | Audit trail |
| JSON for waypoints | Flexible route storage |

---

## 3. API Architecture

### 3.1 Route Structure

```
Base URL: /api/

Authentication:
  POST   /auth/login          - JWT token generation
  POST   /auth/logout         - Token invalidation
  GET    /auth/me             - Current user profile
  PUT    /auth/password       - Password change

Core Entities:
  /orders        - CRUD + /:id/status + /stats/summary
  /vehicles      - CRUD + /:id/status + /:id/maintenance + /stats/summary
  /drivers       - CRUD + /:id/score + /stats/summary
  /routes        - CRUD + /optimize
  /deliveries    - CRUD + /:id/status + /:id/gps + /stats/summary
  /distribution-centers - Read-only

Analytics:
  /analytics/dashboard     - KPI cards
  /analytics/trends        - Time-series data
  /analytics/top-performers - Rankings
  /analytics/calculate-kpis - KPI computation

Intelligence:
  /ai/query         - Natural language Q&A
  /ai/optimize-route - Route optimization

Sustainability:
  /carbon/summary   - Emissions overview
  /carbon/calculate - Calculate for trip
  /carbon/log       - Record emissions
  /carbon/roi       - ROI analysis

Operations:
  /csv/upload       - CSV file upload
  /csv/import       - Process uploaded CSV
  /csv/export       - Export data to CSV
  /alerts           - Notification management
```

### 3.2 Authentication Flow

```
┌──────────┐                    ┌──────────┐                    ┌──────────┐
│  Client  │                    │   API    │                    │Database  │
└────┬─────┘                    └────┬─────┘                    └────┬─────┘
     │                               │                               │
     │  POST /auth/login             │                               │
     │  {username, password}         │                               │
     │──────────────────────────────>│                               │
     │                               │                               │
     │                               │  Verify credentials           │
     │                               │──────────────────────────────>│
     │                               │                               │
     │                               │  Return user + role           │
     │                               │<──────────────────────────────│
     │                               │                               │
     │                               │  Generate JWT (HS256)         │
     │                               │  Payload: {id, role, exp}     │
     │                               │                               │
     │  Return {token, user}         │                               │
     │<──────────────────────────────│                               │
     │                               │                               │
     │  GET /orders                  │                               │
     │  Authorization: Bearer <token>│                               │
     │──────────────────────────────>│                               │
     │                               │                               │
     │                               │  Verify JWT (auth middleware) │
     │                               │  Attach req.user              │
     │                               │                               │
     │  Return orders                │                               │
     │<──────────────────────────────│                               │
     │                               │                               │
```

### 3.3 Middleware Chain

```
Request → CORS → Helmet → Auth → Role/Permission → Route Handler
```

| Middleware | Purpose |
|------------|---------|
| `cors()` | Cross-origin requests |
| `helmet()` | Security headers |
| `authenticateToken` | JWT validation |
| `requireRole('admin')` | Role-based access |
| `requirePermission('create_orders')` | Fine-grained permissions |

---

## 4. Process Flow

### 4.1 Order-to-Delivery Lifecycle

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         ORDER-TO-DELIVERY FLOW                               │
└─────────────────────────────────────────────────────────────────────────────┘

  ┌─────────────┐
  │ 1. ORDER    │
  │    INTAKE   │
  └──────┬──────┘
         │
         ▼
  ┌─────────────┐     ┌─────────────────────────────────────────┐
  │ 2. DATA     │     │ Validation Rules:                       │
  │  VALIDATION │     │ - Required fields present               │
  └──────┬──────┘     │ - Valid DC IDs                          │
         │            │ - Weight/volume within bounds           │
         │            │ - Delivery date in future               │
         │            └─────────────────────────────────────────┘
         ▼
  ┌─────────────┐
  │ 3. LOAD     │──────────────┐
  │  GROUPING   │              │ (Optional for LTL)
  └──────┬──────┘              │
         │                     ▼
         │              ┌─────────────┐
         │              │ Consolidate │
         │              │ orders by   │
         │              │ DC + date   │
         │              └─────────────┘
         │
         ▼
  ┌─────────────┐
  │ 4. ROUTE    │──────────────┐
  │ OPTIMIZATION│              │ AI Module:
  └──────┬──────┘              │ - Nearest neighbor
         │                     │ - Distance matrix
         │                     │ - Traffic patterns
         ▼                     └─────────────────────────────
  ┌─────────────┐
  │ 5. LOAD     │
  │   PLANNING  │
  └──────┬──────┘
         │
         ▼
  ┌─────────────┐     ┌─────────────────────────────────────────┐
  │ 6. ASSIGN   │     │ Assignment Logic:                       │
  │ VEHICLE &   │     │ - Vehicle capacity >= load              │
  │   DRIVER    │     │ - Driver availability                   │
  └──────┬──────┘     │ - Vehicle type matches route            │
         │            │ - DC proximity                          │
         │            └─────────────────────────────────────────┘
         ▼
  ┌─────────────┐
  │ 7. DISPATCH │
  │   CREATE    │
  └──────┬──────┘
         │
         ▼
  ┌─────────────┐     ┌─────────────────────────────────────────┐
  │ 8. REAL-TIME│     │ GPS Logging:                            │
  │  TRACKING   │     │ - Position every 30s                    │
  └──────┬──────┘     │ - Speed monitoring                      │
         │            │ - Geofence alerts                       │
         │            └─────────────────────────────────────────┘
         ▼
  ┌─────────────┐
  │ 9. DELIVERY │
  │  COMPLETE   │
  └──────┬──────┘
         │
         ▼
  ┌─────────────┐     ┌─────────────────────────────────────────┐
  │ 10. KPI     │     │ Metrics Calculated:                     │
  │   LOGGING   │     │ - OTD (on-time delivery)                │
  └─────────────┘     │ - Fuel efficiency                       │
                      │ - Driver score update                   │
                      │ - Carbon emissions                      │
                      └─────────────────────────────────────────┘
```

### 4.2 Status State Machine

```
ORDERS:                          DELIVERIES:
┌─────────┐                      ┌─────────────┐
│ pending │                      │  scheduled  │
└────┬────┘                      └──────┬──────┘
     │ validate                         │ start loading
     ▼                                  ▼
┌─────────┐                      ┌─────────────┐
│validated│                      │   loading   │
└────┬────┘                      └──────┬──────┘
     │ group                            │ depart
     ▼                                  ▼
┌─────────┐                      ┌─────────────┐
│ grouped │                      │  in_progress│
└────┬────┘                      └──────┬──────┘
     │ dispatch                         │ complete
     ▼                                  ▼
┌───────────┐                    ┌─────────────┐    ┌─────────┐
│ dispatched│                    │  completed  │───>│delivered│
└────┬──────┘                    └──────┬──────┘    └─────────┘
     │ in_transit                       │ fail
     ▼                                  ▼
┌───────────┐                    ┌─────────────┐
│ in_transit│                    │   failed    │
└────┬──────┘                    └─────────────┘
     │ deliver
     ▼
┌─────────┐
│delivered│
└─────────┘
```

---

## 5. AI Modules

### 5.1 AI Feature Overview

| Module | Purpose | Algorithm | Data Required |
|--------|---------|-----------|---------------|
| Route Optimization | Find optimal stop sequence | Nearest Neighbor + 2-opt | Coordinates, distances |
| Delay Prediction | Identify at-risk deliveries | Rule-based + historical | Delivery history, timestamps |
| Vehicle Assignment | Recommend best vehicle | Scoring algorithm | Vehicle specs, availability |
| Demand Forecasting | Predict order volume | Moving average | Historical orders |
| Carbon Estimation | Calculate emissions | EPA factors | Distance, fuel type |
| Natural Language Q&A | Query data conversationally | Pattern matching + SQL | All tables |

### 5.2 AI Q&A Intent Classification

```
User Query → Pattern Match → Intent → SQL Query → Response

Intent Categories:
┌────────────────────┬─────────────────────────────────────────────┐
│ Intent             │ Trigger Keywords                            │
├────────────────────┼─────────────────────────────────────────────┤
│ route_optimization │ route, optim*, best, efficient, shortest    │
│ delay_prediction   │ delay, late, risk, behind schedule          │
│ vehicle_assignment │ vehicle, assign, which truck, best vehicle  │
│ dc_location        │ dc, distribution center, warehouse, location│
│ driver_performance │ driver, performance, score, best driver     │
│ carbon_emissions   │ carbon, emission, sustainability, co2       │
│ cost_analysis      │ cost, expense, saving, budget               │
│ kpi_analysis       │ otd, on-time, kpi, metric, target           │
│ demand_forecast    │ forecast, predict, demand, next month       │
│ analytics_overview │ analytics, summary, overview, dashboard     │
└────────────────────┴─────────────────────────────────────────────┘
```

### 5.3 Route Optimization Algorithm

```javascript
// Nearest Neighbor Heuristic
Input: Array of stops [{lat, lng, ...}], optional vehicle_id
Output: Optimized stop sequence + metrics

1. Start at first stop (depot)
2. Find nearest unvisited stop from current position
3. Add to optimized route, mark as visited
4. Repeat until all stops visited
5. Calculate:
   - Total distance (Haversine formula)
   - Estimated time (distance / 40 km/h avg)
   - Fuel estimate (distance / vehicle fuel efficiency)
6. Return optimized route + metrics

Improvement (Phase 2): 2-opt
- For each pair of edges, check if swapping reduces distance
- Swap if improvement found
- Repeat until no improvement possible
```

### 5.4 Delay Prediction Model

```javascript
Risk Factors (weighted):
┌───────────────────────────┬──────────┬─────────────────────────┐
│ Factor                    │ Weight   │ Data Source             │
├───────────────────────────┼──────────┼─────────────────────────┤
│ Historical delay on route │ 25%      │ deliveries.avg_delay    │
│ Time of day (peak hours)  │ 20%      │ scheduled_time          │
│ Vehicle maintenance due   │ 15%      │ vehicles.next_maint.    │
│ Driver safety score       │ 15%      │ drivers.safety_score    │
│ Weather conditions        │ 15%      │ External API (future)   │
│ Order priority            │ 10%      │ orders.priority         │
└───────────────────────────┴──────────┴─────────────────────────┘

Risk Score = Sum(factor_weight * factor_value)
Risk Level: Low (<40), Medium (40-70), High (>70)
```

---

## 6. Distribution Network Design

### 6.1 Center of Gravity Method

```
Purpose: Find optimal DC location to minimize total transportation cost

Formula:
  CenterLat = Σ(Demand_i × Lat_i) / ΣDemand_i
  CenterLng = Σ(Demand_i × Lng_i) / ΣDemand_i

Where:
  - Demand_i = Order volume from customer/region i
  - Lat_i, Lng_i = Coordinates of customer/region i

Implementation:
  1. Query all orders with destination coordinates
  2. Group by geographic cluster (city/province)
  3. Weight each cluster by order count or total weight
  4. Calculate weighted average coordinates
  5. Plot on map for visualization
```

### 6.2 DC Location Decision Matrix

| Factor | Weight | Bangkok | Chiang Mai | Phuket |
|--------|--------|---------|------------|--------|
| Demand Volume | 30% | High | Medium | Low |
| Labor Cost | 15% | Medium | Low | Medium |
| Real Estate | 15% | Low | High | Medium |
| Highway Access | 20% | High | Medium | Low |
| Port Proximity | 20% | High | Low | High |
| **Total Score** | **100%** | **85** | **72** | **68** |

---

## 7. Reverse Logistics

### 7.1 Returns Process Flow

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  Customer   │     │  Dispatcher │     │  Warehouse  │
│   Request   │     │   Review    │     │   Process   │
└──────┬──────┘     └──────┬──────┘     └──────┬──────┘
       │                   │                   │
       │ 1. Submit Return  │                   │
       │    Request        │                   │
       │──────────────────>│                   │
       │                   │                   │
       │                   │ 2. Review &       │
       │                   │    Approve        │
       │                   │                   │
       │ 3. Schedule       │                   │
       │    Pickup         │                   │
       │<──────────────────│                   │
       │                   │                   │
       │ 4. Pickup         │                   │
       │    Completed      │                   │
       │──────────────────────────────────────>│
       │                   │                   │
       │                   │                   │ 5. Inspect
       │                   │                   │    & Classify
       │                   │                   │
       │                   │                   │ 6. Restock /
       │                   │                   │    Recycle /
       │                   │                   │    Reject
       │                   │                   │
       │ 7. Refund         │                   │
       │<──────────────────────────────────────│
       │                   │                   │
```

### 7.2 Returns Status Flow

```
requested → approved → picked_up → inspected → {restocked | recycled | rejected}
```

### 7.3 Returns Metrics

| Metric | Formula | Target |
|--------|---------|--------|
| Return Rate | Returns / Total Orders | < 5% |
| Avg Processing Time | (pickup_date - request_date) | < 3 days |
| Restock Rate | Restocked / Returns | > 60% |
| Return Cost % | Return Cost / Order Value | < 10% |

---

## 8. Green & Safety System

### 8.1 Carbon Calculation

```javascript
// Based on EPA emission factors
const EMISSION_FACTORS = {
  diesel: 2.68,      // kg CO2 per liter
  petrol: 2.31,      // kg CO2 per liter
  electric: 0.0,     // Direct emissions (grid factor separate)
  hybrid: 1.85       // kg CO2 per liter (adjusted)
};

function calculateEmissions(distance_km, fuel_type, fuel_consumed_liters) {
  // Method 1: Direct fuel consumption
  if (fuel_consumed_liters) {
    return fuel_consumed_liters * EMISSION_FACTORS[fuel_type];
  }
  // Method 2: Estimate from distance (average efficiency)
  const estimated_fuel = distance_km / 8; // 8 km/L average
  return estimated_fuel * EMISSION_FACTORS[fuel_type];
}
```

### 8.2 EU CBAM Readiness

| Requirement | Status | Implementation |
|-------------|--------|----------------|
| Emissions Tracking | ✅ | `carbon_emissions` table |
| Reduction Targets | ✅ | 20% target tracked |
| Reporting | ✅ | `/carbon/roi` endpoint |
| Verification | ⚠️ | Third-party audit needed |

### 8.3 Safety System

```
┌─────────────────────────────────────────────────────────────────┐
│                        SAFETY ALERTS                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Driver Behavior Alerts:                                        │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ - Speed > 90 km/h (from GPS logs)                       │   │
│  │ - Harsh braking (speed delta > 30 km/h in 5s)           │   │
│  │ - Fatigue (driving > 4 hours without break)             │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  Maintenance Alerts:                                            │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ - Next maintenance date < 7 days                        │   │
│  │ - Odometer > service interval                           │   │
│  │ - Fuel efficiency drop > 15% (engine issue)             │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
│  Delay Detection:                                               │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │ - actual_duration > estimated_duration × 1.2            │   │
│  │ - GPS position off-route > 5 km                         │   │
│  │ - No GPS update > 15 minutes                            │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## 9. Business Impact

### 9.1 ROI Calculation

```
┌─────────────────────────────────────────────────────────────────┐
│                     ROI ANALYSIS (Annual)                        │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  COST SAVINGS:                                                   │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │ Route Optimization    │ 15% fuel reduction  │ ฿450,000  │    │
│  │ Load Consolidation    │ 10% fewer trips     │ ฿300,000  │    │
│  │ Delay Reduction       │ 30% fewer delays    │ ฿200,000  │    │
│  │ Maintenance (predict) │ 20% fewer breakdowns│ ฿150,000  │    │
│  ├─────────────────────────────────────────────────────────┤    │
│  │ TOTAL ANNUAL SAVINGS                        │ ฿1,100,000│    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  IMPLEMENTATION COSTS:                                           │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │ Development             │ One-time          │ ฿800,000  │    │
│  │ Infrastructure          │ Annual            │ ฿200,000  │    │
│  │ Training                │ One-time          │ ฿100,000  │    │
│  ├─────────────────────────────────────────────────────────┤    │
│  │ TOTAL YEAR 1 COST                         │ ฿1,100,000│    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  ROI = (Benefits - Costs) / Costs × 100                        │
│  ROI = (1,100,000 - 1,100,000) / 1,100,000 = 0% (Year 1)       │
│  ROI = 1,100,000 / 200,000 = 550% (Year 2+)                    │
│                                                                  │
│  PAYBACK PERIOD: 12 months                                      │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 9.2 KPI Comparison (Before vs After)

| KPI | Baseline | Target | After Implementation |
|-----|----------|--------|---------------------|
| On-Time Delivery | 85% | 95% | 94.2% |
| Cost per Trip | ฿1,500 | ฿1,275 | ฿1,320 |
| Vehicle Utilization | 65% | 80% | 78% |
| Delay Rate | 15% | 5% | 6.8% |
| Fuel Efficiency | 7 km/L | 8 km/L | 7.8 km/L |
| Carbon Emissions | 100% | 80% | 82% |

---

## 10. Implementation Roadmap

### 10.1 Phase 1: MVP (Months 1-3)

| Week | Deliverable | Owner | Success Criteria |
|------|-------------|-------|------------------|
| 1-2 | Database setup + schema | Backend | All tables created, seed data loaded |
| 3-4 | Auth + Users CRUD | Backend | Login/logout working, JWT tokens |
| 5-6 | Orders + Deliveries CRUD | Backend | Full lifecycle working |
| 7-8 | Vehicles + Drivers CRUD | Backend | Fleet management complete |
| 9-10 | Routes + GPS tracking | Backend | Real-time position logging |
| 11-12 | Basic Dashboard UI | Frontend | KPI cards, data tables |

**Phase 1 Exit Criteria:**
- [ ] All CRUD operations functional
- [ ] Authentication working
- [ ] Basic data visualization
- [ ] CSV upload working

### 10.2 Phase 2: Intelligence (Months 4-6)

| Week | Deliverable | Owner | Success Criteria |
|------|-------------|-------|------------------|
| 13-14 | Route Optimization AI | AI Team | Nearest neighbor + 2-opt |
| 15-16 | Delay Prediction | AI Team | Risk scoring working |
| 17-18 | Natural Language Q&A | AI Team | 10+ query types supported |
| 19-20 | Carbon Calculator | Backend | Emissions tracking complete |
| 21-22 | Alerts System | Backend | Real-time notifications |
| 23-24 | Analytics Dashboard | Frontend | Charts, trends, comparisons |

**Phase 2 Exit Criteria:**
- [ ] AI modules producing recommendations
- [ ] Carbon tracking operational
- [ ] Alert system functional
- [ ] Pilot customer onboarded

### 10.3 Phase 3: Scale (Months 7-12)

| Week | Deliverable | Owner | Success Criteria |
|------|-------------|-------|------------------|
| 25-28 | Mobile App (Driver) | Mobile | iOS/Android apps |
| 29-32 | IoT Integration | Backend | GPS device integration |
| 33-36 | Advanced Analytics | Data | Predictive models |
| 37-40 | Multi-tenant Support | Backend | Customer portals |
| 41-44 | API Documentation | Tech Writer | OpenAPI spec complete |
| 45-48 | Production Deployment | DevOps | CI/CD, monitoring |

**Phase 3 Exit Criteria:**
- [ ] 100+ daily active users
- [ ] 10,000+ deliveries tracked
- [ ] 99.9% uptime SLA
- [ ] Full feature parity with requirements

---

## 11. Risk Analysis

### 11.1 Risk Matrix

| Risk | Probability | Impact | Mitigation | Owner |
|------|-------------|--------|------------|-------|
| Missing/incomplete CSV data | High | High | Data validation, manual entry fallback | Data Team |
| Driver resistance to tracking | Medium | Medium | Training, incentives, privacy policy | Ops |
| GPS signal instability | Medium | High | Offline mode, cached routes | Tech |
| Wrong optimization recommendations | Low | High | Human-in-the-loop, A/B testing | AI Team |
| Cost overrun | Medium | Medium | Agile sprints, MVP scope | PM |
| SQLite scalability limits | Low | Medium | PostgreSQL migration path | Backend |
| Security breach | Low | Critical | Helmet, JWT, input validation | Security |
| Key person dependency | Medium | High | Documentation, pair programming | Tech Lead |

### 11.2 Risk Mitigation Strategies

**Data Quality Risk:**
```
1. Pre-upload validation (schema check)
2. Preview before import
3. Rollback capability
4. Manual data entry forms as fallback
```

**GPS Instability Risk:**
```
1. Store last known position
2. Dead reckoning for short gaps
3. Driver app offline mode
4. SMS fallback for critical updates
```

**User Adoption Risk:**
```
1. Involve end-users in design
2. Training sessions
3. Quick reference guides
4. Feedback loop (in-app)
```

---

## 12. CSV Upload System

### 12.1 Upload Flow

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Select    │     │   Preview   │     │   Validate  │     │   Import    │
│    File     │     │   & Map     │     │   & Clean   │     │   & Store   │
└──────┬──────┘     └──────┬──────┘     └──────┬──────┘     └──────┬──────┘
       │                   │                   │                   │
       │ 1. Choose CSV     │                   │                   │
       │──────────────────>│                   │                   │
       │                   │                   │                   │
       │                   │ 2. Show preview   │                   │
       │                   │ (first 10 rows)   │                   │
       │                   │──────────────────>│                   │
       │                   │                   │                   │
       │                   │                   │ 3. Validate       │
       │                   │                   │ - Missing values  │
       │                   │                   │ - Duplicates      │
       │                   │                   │ - Type check      │
       │                   │                   │                   │
       │                   │                   │                   │ 4. Import
       │                   │                   │                   │ - Transform
       │                   │                   │                   │ - Insert
       │                   │                   │                   │
       │<──────────────────────────────────────────────────────────│
       │                   │                   │                   │
       │ 5. Confirm        │                   │                   │
       │    Success        │                   │                   │
       │                   │                   │                   │
```

### 12.2 CSV Validation Rules

| Check | Description | Action on Failure |
|-------|-------------|-------------------|
| Header match | Required columns present | Block import |
| Type validation | Numbers are numeric | Coerce or block |
| Duplicate check | No duplicate IDs | Warn or block |
| FK validation | Referenced IDs exist | Block or create |
| Range check | Values in valid range | Coerce or block |
| Date format | Valid ISO date | Parse or block |

### 12.3 Supported CSV Types

| Type | Required Columns | Target Table |
|------|------------------|--------------|
| orders | order_number, origin, destination, weight, volume | orders |
| vehicles | vehicle_code, plate_number, type, capacity | vehicles |
| drivers | employee_id, name, license, status | drivers |
| deliveries | delivery_code, order_id, vehicle_id, status | deliveries |
| gps_logs | delivery_id, latitude, longitude, timestamp | gps_logs |

---

## 13. Frontend UX/UI

### 13.1 Design System

```
Color Palette:
┌─────────────────────────────────────────────────────────────────┐
│ Primary:   Navy Blue    │ #1e3a5f │ Sidebar, headers           │
│ Accent:    Teal         │ #0d9488 │ Buttons, highlights        │
│ Neutral:   Gray Scale   │ #f3f4f6 │ Backgrounds                │
│ Success:   Green        │ #10b981 │ OTD, positive metrics      │
│ Warning:   Amber        │ #f59e0b │ Delays, attention          │
│ Error:     Red          │ #ef4444 │ Critical alerts            │
└─────────────────────────────────────────────────────────────────┘

Typography:
- Font Family: Inter (primary), JetBrains Mono (data)
- Scale: 12px, 14px, 16px, 20px, 24px, 32px

Components:
- KPI Cards (metric, delta, sparkline)
- Data Tables (sortable, filterable, paginated)
- Interactive Map (Leaflet, markers, polylines)
- Charts (line, bar, pie via Recharts)
- Forms (validated, accessible)
- Modals (confirmations, details)
- Toast Notifications (success, error, warning)
```

### 13.2 Page Layout

```
┌─────────────────────────────────────────────────────────────────┐
│ [Logo]  Smart Transport                          [User] [Bell]  │
├─────────┬───────────────────────────────────────────────────────┤
│         │                                                       │
│ 📊 Dash │  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐ │
│ 📦 Orders│  │   OTD   │  │  Cost   │  │  Fleet  │  │ Carbon  │ │
│ 🚛 Fleet │  │  94.2%  │  │  ฿1.3M  │  │   78%   │  │  -18%   │ │
│ 👨‍✈️ Drivers│  │  ↑ 2.1%  │  │  ↓ 8%   │  │  ↑ 5%   │  │  ↑ 3%   │ │
│ 🗺️ Routes│  └─────────┘  └─────────┘  └─────────┘  └─────────┘ │
│ 📍 Track │                                                       │
│ 📈 Analytics│  ┌─────────────────────────┐  ┌─────────────────┐ │
│ ♿ Sustainability│  │     Delivery Trends     │  │   Alerts      │ │
│ ⚙️ Settings│  │     [Line Chart]        │  │   • Delay #123  │ │
│         │  │                           │  │   • Maint #45   │ │
│         │  │                           │  │   • Low fuel #7 │ │ │
│         │  └─────────────────────────┘  └─────────────────┘ │
│         │                                                       │
│         │  ┌─────────────────────────────────────────────────┐ │
│         │  │              Interactive Map                    │ │
│         │  │         [Leaflet - Vehicle Positions]           │ │
│         │  └─────────────────────────────────────────────────┘ │
│         │                                                       │
└─────────┴───────────────────────────────────────────────────────┘
```

### 13.3 Responsive Breakpoints

| Breakpoint | Width | Layout |
|------------|-------|--------|
| Mobile | < 640px | Single column, collapsed nav |
| Tablet | 640-1024px | Two columns, icon nav |
| Desktop | > 1024px | Full sidebar, dashboard grid |

---

## 14. Real-World Features

### 14.1 Vehicle Maintenance Tracking

```
Maintenance Types:
- Routine (scheduled service)
- Repair (breakdown)
- Inspection (regulatory)
- Tire Change
- Oil Change

Triggers:
- Odometer threshold (every 10,000 km)
- Time-based (every 3 months)
- Fuel efficiency drop (>15% = engine check)

Alerts:
- Due in 7 days
- Overdue
- Cost threshold exceeded
```

### 14.2 Driver Scoring

```
Score Components (0-100):
┌─────────────────────┬──────────┬──────────────────────────────┐
│ Component           │ Weight   │ Calculation                  │
├─────────────────────┼──────────┼──────────────────────────────┤
│ On-Time Rate        │ 40%      │ (on_time / total) × 100      │
│ Safety Events       │ 30%      │ 100 - (events × 5)           │
│ Fuel Efficiency     │ 20%      │ (actual / target) × 100      │
│ Customer Feedback   │ 10%      │ Avg rating × 20              │
└─────────────────────┴──────────┴──────────────────────────────┘

Score Updates:
- After each delivery (on-time)
- Weekly (fuel efficiency)
- Per incident (safety)
```

### 14.3 ETA Prediction

```
ETA = Current Time + (Remaining Distance / Avg Speed) + Buffer

Factors:
- Historical route duration
- Time of day (traffic)
- Weather (future integration)
- Driver behavior
- Vehicle type

Confidence Levels:
- High: < 10 min variance (80%+ historical accuracy)
- Medium: 10-30 min variance
- Low: > 30 min variance
```

### 14.4 Exception Management

| Exception | Detection | Action |
|-----------|-----------|--------|
| Delay > 30 min | Duration tracking | Alert dispatcher |
| Off-route | GPS geofence | Notify driver |
| Vehicle breakdown | Status update | Reassign delivery |
| Customer unavailable | Driver report | Reschedule |
| Address not found | GPS + report | Support call |

### 14.5 Notification Center

```
┌─────────────────────────────────────────────────────────────────┐
│  Notifications (Bell Icon)                                       │
├─────────────────────────────────────────────────────────────────┤
│  🔴 Critical (immediate action)                                  │
│     - Vehicle breakdown on Route A1                             │
│     - Delay > 2 hours for Order #12345                          │
│                                                                  │
│  🟡 Warning (review needed)                                      │
│     - Maintenance due for Vehicle V001                          │
│     - Low fuel alert for Truck T042                             │
│                                                                  │
│  🟢 Info (awareness)                                             │
│     - Driver D001 completed delivery                            │
│     - New order received                                        │
│                                                                  │
│  Actions: Mark Read | Mark All Read | Configure Alerts          │
└─────────────────────────────────────────────────────────────────┘
```

### 14.6 Audit Log

```
Every state change creates an audit record:

{
  "user_id": 1,
  "action": "UPDATE_STATUS",
  "entity_type": "order",
  "entity_id": 12345,
  "old_values": {"status": "pending"},
  "new_values": {"status": "validated"},
  "ip_address": "192.168.1.100",
  "timestamp": "2026-03-27T10:30:00Z"
}
```

### 14.7 SLA Monitoring

```
SLA Tiers:
┌─────────────┬──────────────┬──────────────┬──────────────┐
│ Tier        │ Standard     │ Express      │ Same-Day     │
├─────────────┼──────────────┼──────────────┼──────────────┤
│ Max Hours   │ 48           │ 24           │ 8            │
│ Target OTD  │ 90%          │ 95%          │ 98%          │
│ Penalty     │ None         │ 5% discount  │ 10% discount │
└─────────────┴──────────────┴──────────────┴──────────────┘

Tracking:
- Clock starts at order validation
- Clock stops at delivery completion
- Breach alerts at 80%, 90%, 100% of SLA time
```

### 14.8 Cost Breakdown

```
Cost Components per Delivery:
┌─────────────────────────────────────────────────────────────────┐
│ Component        │ % of Total │ Calculation                    │
├─────────────────────────────────────────────────────────────────┤
│ Fuel            │ 35%        │ liters × price/liter            │
│ Driver Labor    │ 25%        │ hours × hourly_rate             │
│ Vehicle Deprec. │ 15%        │ distance × depreciation/km      │
│ Maintenance     │ 10%        │ distance × maint_rate/km        │
│ Overhead        │ 10%        │ allocated fixed costs           │
│ Toll/Parking    │ 5%         │ actual receipts                 │
└─────────────────────────────────────────────────────────────────┘

Total Cost = Sum of all components
Cost per km = Total Cost / distance
Cost per kg = Total Cost / weight
```

### 14.9 Fuel Tracking

```
Fuel Log Entry:
- Vehicle ID
- Driver ID
- DC ID (location)
- Fuel type
- Quantity (liters)
- Price per liter
- Odometer reading
- Timestamp

Metrics:
- km per liter (efficiency)
- Cost per km
- Monthly fuel spend
- Tank-to-tank comparison
```

### 14.10 Empty Mileage Tracking

```
Empty Mileage = Distance without cargo / Total Distance

Types:
- Deadhead (DC to pickup)
- Repositioning (drop-off to next pickup)
- Return to base

Target: < 20% empty mileage

Optimization:
- Backhaul matching
- Zone-based dispatch
- Multi-stop consolidation
```

---

## 15. Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              DATA FLOW OVERVIEW                              │
└─────────────────────────────────────────────────────────────────────────────┘

  EXTERNAL SOURCES                    INTERNAL FLOW                    OUTPUTS
  ┌─────────────┐                                                      ┌──────────┐
  │   CSV       │─────────────────────────────────────────────────────>│ Database │
  │   Files     │                     ┌─────────────┐                  │          │
  └─────────────┘                     │             │                  └────┬─────┘
                                      │  Ingestion  │                       │
  ┌─────────────┐                     │   Module    │                       ▼
  │   Manual    │────────────────────>│             │              ┌────────────────┐
  │   Entry     │                     └─────────────┘              │   Smart        │
  └─────────────┘                                                  │   Transport    │
                                                                   │   Database     │
  ┌─────────────┐                                                  │                │
  │   GPS       │─────────────────────────────────────────────────>│                │
  │   Devices   │                                                  │                │
  └─────────────┘                                                  └───────┬────────┘
                                                                           │
                          ┌────────────────────────────────────────────────┤
                          │                                                │
                          ▼                                                ▼
                  ┌───────────────┐                               ┌───────────────┐
                  │  API Layer    │                               │  AI Engine    │
                  │  (Express)    │                               │  (Analysis)   │
                  └───────┬───────┘                               └───────┬───────┘
                          │                                               │
                          ▼                                               ▼
                  ┌───────────────┐                               ┌───────────────┐
                  │   Frontend    │                               │  KPI/Metrics  │
                  │  (React)      │                               │  Calculation  │
                  └───────────────┘                               └───────────────┘
```

---

## 16. Executive Summary

### 16.1 System Capabilities

| Capability | Description | Business Value |
|------------|-------------|----------------|
| Order Management | Full lifecycle from intake to delivery | Visibility, control |
| Fleet Management | Vehicles, drivers, maintenance | Asset optimization |
| Route Optimization | AI-powered stop sequencing | 15% fuel savings |
| Real-time Tracking | GPS position, status updates | Customer visibility |
| Analytics Dashboard | KPIs, trends, insights | Data-driven decisions |
| Carbon Tracking | Emissions calculation, reporting | Sustainability goals |
| Natural Language Q&A | Query data conversationally | Democratized analytics |

### 16.2 Success Metrics

| Metric | Current | Target | Timeline |
|--------|---------|--------|----------|
| OTD Rate | 85% | 95% | 6 months |
| Cost Reduction | - | 15% | 12 months |
| Carbon Reduction | - | 20% | 12 months |
| Automation | 0 | 3 processes | 6 months |

### 16.3 Next Steps

1. **Immediate (Week 1-2):**
   - [ ] Set up development environment
   - [ ] Initialize database with seed data
   - [ ] Implement authentication

2. **Short-term (Month 1):**
   - [ ] Complete CRUD for all entities
   - [ ] Build CSV upload system
   - [ ] Create basic dashboard

3. **Medium-term (Month 3):**
   - [ ] Deploy AI modules
   - [ ] Pilot with real data
   - [ ] Iterate based on feedback

---

## Appendix A: API Endpoint Reference

See individual route files in `backend/src/routes/` for complete endpoint documentation.

## Appendix B: Database Schema

See `database/schema.sql` for complete DDL.

## Appendix C: Frontend Component Tree

```
src/
├── App.jsx                    # Root component, routing
├── context/
│   └── AuthContext.jsx        # Auth state management
├── layouts/
│   └── DashboardLayout.jsx    # Sidebar, header, content area
├── pages/
│   ├── Dashboard.jsx          # KPI cards, charts, map
│   ├── Orders.jsx             # Order list, create, edit
│   ├── Fleet.jsx              # Vehicle management
│   ├── Drivers.jsx            # Driver management
│   ├── Routes.jsx             # Route planning
│   ├── Tracking.jsx           # Real-time map
│   ├── Analytics.jsx          # Deep analytics
│   ├── Sustainability.jsx     # Carbon dashboard
│   └── Settings.jsx           # System config
├── services/
│   ├── api.js                 # Axios instance
│   └── index.js               # API wrappers
└── components/                # Reusable UI components
```

---

**Document End**
