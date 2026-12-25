# LogiTrack — Smart Logistics & Supply Chain Platform

Full-stack logistics management platform built with **Java 21 + Spring Boot 3.3.5 + PostgreSQL** (`backend/`) and **React.js + Pure CSS** (`frontend/`).

## Implemented Modules

- **Auth & RBAC**: JWT Access + Refresh token rotation, BCrypt hashing, Roles (`ADMIN`, `OPERATIONS_MANAGER`, `WAREHOUSE_MANAGER`, `DELIVERY_PARTNER`, `CUSTOMER`), logout revocation
- **Command Center & Analytics**: Live KPIs, 7-day SVG revenue trend chart, order lifecycle donut chart, warehouse utilization gauges, delivery partner leaderboard
- **Orders**: Idempotent creation (`Idempotency-Key`), pessimistic stock locking, full lifecycle transition validation, automatic stock release on cancellation, audit timeline drawer
- **Product Catalog**: CRUD with search, category filters, SKU validation, delete protection when linked to orders
- **Inventory & Audit Log**: Warehouse stock matrix, low-stock alerts, stock adjustments (`+` / `-`), complete movement ledger
- **Warehouses**: Capacity tracking, utilization rings, add hubs, toggle active/maintenance status
- **Shipments & Live Tracking**: Public tracking lookup (`/api/v1/shipments/track/{trackingNumber}`), delivery partner assignment, transit checkpoints, proof of delivery, shipment event timeline
- **Delivery Partners**: Onboarding, vehicle types, availability toggle, active/completed counts, ratings
- **Notifications**: Auto-generated alerts for orders, shipments, low stock, and incidents with mark-read controls
- **Incidents**: Operational delay/outage reporting and resolution workflow
- **Users & Roles**: Admin role management panel
- **Observability & Docs**: Correlation ID filter (`X-Correlation-Id`), Spring Boot Actuator (`/actuator/health`), Swagger UI (`/swagger-ui.html`)

## Quick Start (Windows PowerShell)

### 1. Run Backend (Port `8081`)
```powershell
cd "C:\Users\Admin\Desktop\smart logistic\backend"
$env:DB_URL="jdbc:postgresql://localhost:5432/logitrack_db"
$env:DB_USERNAME="postgres"
$env:DB_PASSWORD="your_postgres_password"
mvn spring-boot:run
```
- Health: `http://localhost:8081/actuator/health`
- Swagger UI: `http://localhost:8081/swagger-ui.html`

### 2. Run Frontend (Port `5173`)
```powershell
cd "C:\Users\Admin\Desktop\smart logistic\frontend"
npm install
npm run dev
```
Open: `http://localhost:5173`

### 3. Run Unit Tests
```powershell
cd "C:\Users\Admin\Desktop\smart logistic\backend"
mvn test
```

## Demo Accounts (Seeded Automatically When `SEED_ENABLED=true`)
Default local demo password: **`ChangeMe@123`** *(override via `SEED_DEMO_PASSWORD`)*

| Role | Email |
|---|---|
| Admin | `admin@logitrack.local` |
| Operations Manager | `ops@logitrack.local` |
| Warehouse Manager | `warehouse@logitrack.local` |
| Delivery Partner | `driver@logitrack.local` |
| Customer | `customer@logitrack.local` |

## Docker Compose
Create a `.env` file with `DB_PASSWORD=your_password` and `JWT_SECRET=a_32_plus_char_secret_value`, then run:
```powershell
docker compose up --build
```
- Frontend: `http://localhost:3000`
- Backend: `http://localhost:8081`
