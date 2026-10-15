# PostgreSQL with TypeORM

The PostgreSQL repositories use TypeORM through Nest's `TypeOrmModule`. Set
`POSTGRES_DATABASE_URL` as before. The MongoDB product adapter and its `DATABASE`
selection remain available; the application still requires its existing MongoDB,
email, and Stripe configuration.

The npm override for TypeORM's optional `mongodb` peer preserves the project's
existing native MongoDB driver. TypeORM is configured only for PostgreSQL;
the MongoDB product adapter uses the native driver directly. Revisit this
override before configuring TypeORM itself to connect to MongoDB.

`synchronize`, `dropSchema`, and `migrationsRun` are disabled. Starting the app
does not change tables or run migrations. Entity mappings preserve existing table
and column names, enum types, integer money amounts, timestamp types, and foreign
keys. Domain entities remain independent of the ORM.

Persistence entities live in `src/shared/infrastructure/database/postgres/entities/`,
with one `.entity.ts` file per table. The folder's `index.ts` exports the records
and registers them in `postgresEntities`. Add new records to that list and import
related records directly from their files inside the folder.

## Existing databases

No schema or data conversion is required for a database with all four historical
SQL migrations applied. Back up the database and verify the schema on a copy
before deployment. The original SQL and snapshots remain in `drizzle/` as history;
Drizzle is no longer a dependency or runtime component.

Before using TypeORM migrations against an existing database, compare its schema
with `src/shared/infrastructure/database/postgres/migrations/1792022400000-initial-schema.ts`.
All five tables, both enums, columns, defaults, unique constraints, and foreign
keys must be present. An incomplete database must first be brought to that
baseline using reviewed SQL; do not fake a migration on an incomplete schema.

After confirming that the complete baseline already exists, record it without
executing the baseline DDL:

```sh
npm run migration:show
npm run migration:run -- --fake
```

Use `--fake` only for this initial adoption, while the baseline is the only
pending migration. It marks every pending migration as applied. No migration
commands have been executed automatically as part of this code change.

## Empty databases

On a new, empty PostgreSQL database:

```sh
npm run migration:run
```

The baseline creates the schema using the original SQL. It intentionally fails
if tables already exist, rather than skipping or replacing them. Its automatic
rollback is disabled because dropping the baseline would destroy application
data.

## Future changes

Update the persistence entities, then generate and review a migration against a
development database that matches the deployed schema:

```sh
npm run migration:generate -- src/shared/infrastructure/database/postgres/migrations/DescribeChange
npm run migration:show
npm run migration:run
```

Migration commands load `.env` using Nest Config and require
`POSTGRES_DATABASE_URL`. Review generated SQL and test on a disposable database
before deployment. `npm run migration:revert` reverts the most recent migration;
the baseline explicitly refuses this operation.
