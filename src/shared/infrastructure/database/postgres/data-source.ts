import 'reflect-metadata';
import { ConfigModule } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { postgresOptions } from './postgres.options';

void ConfigModule.forRoot({ ignoreEnvVars: false });

const url = process.env.POSTGRES_DATABASE_URL;
if (!url)
  throw new Error('POSTGRES_DATABASE_URL must be set to use the TypeORM CLI.');

export default new DataSource(postgresOptions(url));
