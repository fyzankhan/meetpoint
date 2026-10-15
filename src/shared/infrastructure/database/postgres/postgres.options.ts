import { DataSourceOptions } from 'typeorm';
import { postgresEntities } from './entities';
import { join } from 'node:path';

export function postgresOptions(url: string): DataSourceOptions {
  return {
    type: 'postgres',
    url,
    entities: postgresEntities,
    migrations: [join(__dirname, 'migrations', '*{.ts,.js}')],
    synchronize: false,
    migrationsRun: false,
    dropSchema: false,
  };
}
