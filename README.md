# MeetPoint API

MeetPoint is a NestJS e-commerce backend built with TypeScript and a layered
clean-architecture approach.

The API includes:

- Customer registration and management
- Product creation, listing, and deletion
- Order placement and lifecycle management
- Stripe checkout and payment confirmation
- Email notifications through SMTP
- Domain events, queries, and order sagas

## Technology

- NestJS, TypeScript, and CQRS
- PostgreSQL with TypeORM for customers, orders, and payments
- MongoDB for product persistence
- Stripe for payments
- Nodemailer for email notifications

## Architecture

MeetPoint follows a modular, DDD-inspired Clean Architecture. Each business
module represents a business area and is organized into layers:

```text
src/
├── customers/
├── product/
├── order/
├── payment/
└── shared/
```

- `domain/` contains entities, value objects, domain events, and business rules.
- `application/` contains use cases, commands, queries, ports, and event handlers.
- `infrastructure/` contains database repositories and external service adapters.
- `presentation/` contains controllers and request/response DTOs.
- `shared/` contains common domain utilities, database setup, and exception filters.

The project uses DDD concepts such as domain entities, value objects, domain
events, repositories, and business rules. Customer, product, order, and payment
are separated into independent business modules.

Dependencies point inward: application code depends on ports, while
infrastructure adapters implement those ports. This keeps business logic
independent from databases and external services.

## Getting started

### Requirements

- Node.js
- PostgreSQL
- MongoDB
- Stripe account and SMTP credentials

### Install

```bash
npm install
```

Create a `.env` file with the required configuration:

```env
PORT=3000
POSTGRES_DATABASE_URL=postgres://postgres:postgres@localhost:5432/clean_shop
MONGODB_URI=mongodb://localhost:27017
MONGODB_DB_NAME=clean_shop
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret
STRIPE_SUCCESS_URL=http://localhost:3000/success
SMTP_HOST=your_smtp_host
SMTP_PORT=587
SMTP_USER=your_smtp_user
SMTP_PASSWORD=your_smtp_password
SMTP_FROM=no-reply@example.com
```

Start the databases with Docker, if needed:

```bash
docker compose up -d
```

Run the database migrations, then start the API:

```bash
npm run migration:run
npm run start:dev
```

The API runs on `http://localhost:3000` by default.

## Useful commands

```bash
npm run build       # Build the application
npm run test        # Run unit tests
npm run test:e2e    # Run end-to-end tests
npm run test:cov    # Generate test coverage
npm run lint        # Check and fix lint issues
```

See [docs/typeorm.md](docs/typeorm.md) for PostgreSQL and migration details.
