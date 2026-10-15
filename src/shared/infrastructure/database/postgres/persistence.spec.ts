import 'reflect-metadata';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { DataSource, QueryResult } from 'typeorm';
import { postgresOptions } from './postgres.options';
import { CustomerRecord, ProductRecord } from './entities';
import { TypeOrmCustomerRepository } from '../../../../customers/infrastructure/adapters/typeorm-customer.repository';
import { TypeOrmProductRepository } from '../../../../product/infrastructure/adapters/typeorm-product.repository';
import { TypeOrmOrderRepository } from '../../../../order/infrastructure/adapters/typeorm-order.repository';
import { TypeOrmPaymentRepository } from '../../../../payment/infrastructure/adapters/typeorm-payment.repository';
import { Customer } from '../../../../customers/domain/entities/customer.entity';
import { Email } from '../../../../customers/domain/value-objects/email.vo';
import { Product } from '../../../../product/domain/entities/product.entity';
import { Order } from '../../../../order/domain/entities/order.entity';
import { OrderItem } from '../../../../order/domain/entities/order-item.entity';
import { ShippingAddress } from '../../../../order/domain/value-objects/shipping-address.vo';
import { Payment } from '../../../../payment/domain/entities/payment.entity';
import { Money } from '../../../domain/value-objects/money.vo';

class MetadataDataSource extends DataSource {
  prepareMetadata() {
    return this.buildMetadatas();
  }
}

describe('TypeORM PostgreSQL compatibility (without a database connection)', () => {
  let db: MetadataDataSource;

  beforeEach(async () => {
    db = new MetadataDataSource(
      postgresOptions('postgres://unused:unused@localhost/unused'),
    );
    await db.prepareMetadata();
  });

  function captureQueries(failOn?: string) {
    const runner = db.createQueryRunner();
    jest.spyOn(db, 'createQueryRunner').mockReturnValue(runner);
    jest.spyOn(runner, 'connect').mockResolvedValue(undefined);
    jest.spyOn(runner, 'release').mockResolvedValue(undefined);
    const query = jest
      .spyOn(runner, 'query')
      .mockImplementation((sql: string) => {
        if (failOn && sql.includes(failOn))
          return Promise.reject(new Error('simulated write failure'));
        return Promise.resolve(
          Object.assign(new QueryResult(), {
            records: [],
            raw: [],
            affected: 1,
          }),
        );
      });
    return query;
  }

  function fixtures() {
    const customer = Customer.register(
      Email.create('test@example.com'),
      'Test',
      'User',
      '12345',
    );
    const product = Product.create(
      'Test product',
      'Description',
      'TEST-001',
      12.34,
      'USD',
      10,
    );
    const item = OrderItem.create(
      product.id.getValue(),
      product.name,
      product.price,
      2,
      Money.create(1, 'USD'),
    );
    const order = Order.place(
      customer.getId().getValue(),
      [item],
      ShippingAddress.create({
        street: 'Main street',
        city: 'City',
        state: 'State',
        zipCode: '12345',
        country: 'US',
      }),
    );
    return { customer, product, item, order };
  }

  it('disables automatic DDL and loads the baseline migration', () => {
    expect(db.options).toMatchObject({
      synchronize: false,
      dropSchema: false,
      migrationsRun: false,
    });
    expect(db.migrations.map((migration) => migration.name)).toEqual([
      'InitialSchema1792022400000',
    ]);
  });

  it('maps every historical column, nullability, type, and primary key', () => {
    const history = resolve(process.cwd(), 'drizzle');
    const sql = readdirSync(history)
      .filter((name) => name.endsWith('.sql'))
      .sort()
      .map((name) => readFileSync(resolve(history, name), 'utf8'))
      .join('\n');
    const tables = [...sql.matchAll(/CREATE TABLE "(\w+)" \(([\s\S]*?)\n\);/g)];
    expect(db.entityMetadatas).toHaveLength(tables.length);
    for (const [, table, body] of tables) {
      const metadata = db.entityMetadatas.find(
        (entity) => entity.tableName === table,
      )!;
      const columns = [
        ...body.matchAll(
          /^\s*"(\w+)" (uuid|varchar|text|integer|boolean|timestamp|"order_status"|"payment_status")(?:\((\d+)\))?([^\n]*)/gm,
        ),
      ];
      expect(metadata.columns).toHaveLength(columns.length);
      for (const [, name, type, length, modifiers] of columns) {
        const column = metadata.columns.find(
          (column) => column.databaseName === name,
        )!;
        expect(column).toBeDefined();
        expect(column.type).toBe(type.startsWith('"') ? 'enum' : type);
        expect(column.isNullable).toBe(!modifiers.includes('NOT NULL'));
        expect(column.isPrimary).toBe(modifiers.includes('PRIMARY KEY'));
        if (length) expect(column.length).toBe(length);
        if (type.startsWith('"'))
          expect(column.enumName).toBe(type.replaceAll('"', ''));
      }
    }
    expect(
      db.entityMetadatas
        .flatMap((entity) => entity.foreignKeys)
        .map((key) => key.name)
        .sort(),
    ).toEqual([
      'order_items_order_id_orders_id_fk',
      'order_items_product_id_products_id_fk',
      'orders_customer_id_customers_id_fk',
      'payments_order_id_orders_id_fk',
    ]);
  });

  it('upserts customers, products and payments without overwriting creation timestamps or ownership', async () => {
    const query = captureQueries();
    const { customer, product, order } = fixtures();
    await new TypeOrmCustomerRepository(db).save(customer);
    await new TypeOrmProductRepository(db).save(product);
    await new TypeOrmPaymentRepository(db).save(
      Payment.initiate(order.id.getValue(), order.getTotal()),
    );
    for (const [sql] of query.mock.calls) {
      expect(sql).toContain('ON CONFLICT ( "id" ) DO UPDATE SET');
      const update = sql.split('DO UPDATE SET')[1].split(' RETURNING ')[0];
      expect(update).not.toContain('created_at');
      expect(update).not.toContain('order_id');
    }
    expect(query.mock.calls[1][1]).toContain(1234);
  });

  it('writes the order and items in one transaction and scopes item removal to its order', async () => {
    const query = captureQueries();
    const { order } = fixtures();
    await new TypeOrmOrderRepository(db).save(order);
    const statements = query.mock.calls.map((call) => call[0]);
    expect(statements[0]).toBe('START TRANSACTION');
    expect(statements.at(-1)).toBe('COMMIT');
    expect(statements[1]).toContain('INSERT INTO "orders"');
    expect(statements[2]).toContain('INSERT INTO "order_items"');
    expect(
      statements[2].split('DO UPDATE SET')[1].split(' RETURNING ')[0],
    ).not.toContain('created_at');
    expect(statements[3]).toContain(
      'WHERE "order_id" = $1 AND "id" NOT IN ($2)',
    );
    expect(query.mock.calls[3][1]).toEqual([
      order.id.getValue(),
      order.items[0].getId().getValue(),
    ]);
  });

  it('rolls back when an item write fails', async () => {
    const query = captureQueries('INSERT INTO "order_items"');
    await expect(
      new TypeOrmOrderRepository(db).save(fixtures().order),
    ).rejects.toThrow('simulated write failure');
    expect(query.mock.calls.map((call) => call[0])).toContain('ROLLBACK');
    expect(query.mock.calls.map((call) => call[0])).not.toContain('COMMIT');
  });

  it('deletes all stored items when an order has no items', async () => {
    const query = captureQueries();
    const { order } = fixtures();
    const empty = Order.reconstitute({
      id: order.id,
      customerId: order.customerId,
      status: order.status,
      items: [],
      shippingAddress: order.shippingAddress,
      trackingNumber: null,
      notes: null,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    });
    await new TypeOrmOrderRepository(db).save(empty);
    const deletion = query.mock.calls.find((call) =>
      call[0].startsWith('DELETE'),
    )!;
    expect(deletion[0]).toBe('DELETE FROM "order_items" WHERE "order_id" = $1');
    expect(deletion[1]).toEqual([order.id.getValue()]);
  });

  it('applies false and zero price filters with rounded cents', async () => {
    const builder = db
      .getRepository(ProductRecord)
      .createQueryBuilder('product');
    jest
      .spyOn(db.getRepository(ProductRecord), 'createQueryBuilder')
      .mockReturnValue(builder);
    jest.spyOn(builder, 'getMany').mockResolvedValue([]);
    await new TypeOrmProductRepository(db).findAll({
      isActive: false,
      minPrice: 0,
      maxPrice: 12.345,
    });
    expect(builder.getParameters()).toEqual({
      isActive: false,
      minPrice: 0,
      maxPrice: 1235,
    });
    expect(builder.getSql()).toContain('"product"."price_amount" >= $2');
  });

  it('preserves nullable customer fields and timestamps when reading an existing row', async () => {
    const { customer } = fixtures();
    const row: CustomerRecord = {
      id: customer.getId().getValue(),
      email: 'test@example.com',
      firstName: 'Test',
      lastName: 'User',
      phone: null,
      isActive: false,
      createdAt: new Date('2020-01-01T00:00:00Z'),
      updatedAt: new Date('2021-01-01T00:00:00Z'),
    };
    jest
      .spyOn(db.getRepository(CustomerRecord), 'findOneBy')
      .mockResolvedValue(row);
    const loaded = await new TypeOrmCustomerRepository(db).findById(
      customer.getId(),
    );
    expect(loaded?.getPhone()).toBeNull();
    expect(loaded?.getIsActive()).toBe(false);
    expect(loaded?.getCreatedAt()).toEqual(row.createdAt);
    expect(loaded?.getUpdatedAt()).toEqual(row.updatedAt);
  });

  it('creates the baseline with exactly the historical SQL statements', async () => {
    const history = resolve(process.cwd(), 'drizzle');
    const sql = readdirSync(history)
      .filter((name) => name.endsWith('.sql'))
      .sort()
      .map((name) => readFileSync(resolve(history, name), 'utf8'))
      .join('\n');
    const normalize = (statement: string) =>
      statement.trim().replace(/\s+/g, ' ');
    const expected = sql
      .replaceAll('--> statement-breakpoint', '')
      .split(';')
      .filter((statement) => statement.trim())
      .map(normalize);
    const runner = db.createQueryRunner();
    const query = jest.spyOn(runner, 'query').mockResolvedValue(undefined);
    await db.migrations[0].up(runner);
    expect(query.mock.calls.map(([statement]) => normalize(statement))).toEqual(
      expected,
    );
  });

  it('refuses destructive rollback of the baseline', async () => {
    await expect(db.migrations[0].down(db.createQueryRunner())).rejects.toThrow(
      'cannot be reverted automatically',
    );
  });
});
