import { Injectable } from '@nestjs/common';
import { CustomerRepositoryPort } from '../../../customers/application/ports/customer.repository.port';
import { DataSource } from 'typeorm';
import { Customer } from '../../../customers/domain/entities/customer.entity';
import { CustomerRecord } from '../../../shared/infrastructure/database/postgres/entities';
import { CustomerId } from '../../../customers/domain/value-objects/customer-id.vo';
import { Email } from '../../../customers/domain/value-objects/email.vo';

type CustomerRow = CustomerRecord;

@Injectable()
export class TypeOrmCustomerRepository implements CustomerRepositoryPort {
  constructor(private readonly db: DataSource) {}

  async save(customer: Customer): Promise<void> {
    const row = TypeOrmCustomerRepository.toPersistence(customer);
    await this.db
      .createQueryBuilder()
      .insert()
      .into(CustomerRecord)
      .values(row)
      .orUpdate(
        [
          'email',
          'first_name',
          'last_name',
          'phone',
          'is_active',
          'updated_at',
        ],
        ['id'],
      )
      .execute();
  }

  async findById(id: CustomerId): Promise<Customer | null> {
    const row = await this.db
      .getRepository(CustomerRecord)
      .findOneBy({ id: id.getValue() });
    return row ? TypeOrmCustomerRepository.toDomain(row) : null;
  }

  async findByEmail(email: Email): Promise<Customer | null> {
    const row = await this.db
      .getRepository(CustomerRecord)
      .findOneBy({ email: email.getValue() });
    return row ? TypeOrmCustomerRepository.toDomain(row) : null;
  }

  async findAll(): Promise<Customer[]> {
    return (await this.db.getRepository(CustomerRecord).find()).map((row) =>
      TypeOrmCustomerRepository.toDomain(row),
    );
  }

  async delete(id: CustomerId): Promise<void> {
    await this.db.getRepository(CustomerRecord).delete({ id: id.getValue() });
  }

  private static toPersistence(customer: Customer): CustomerRecord {
    return {
      id: customer.getId().getValue(),
      email: customer.getEmail().getValue(),
      firstName: customer.getFirstName(),
      lastName: customer.getLastName(),
      phone: customer.getPhone(),
      isActive: customer.getIsActive(),
      createdAt: customer.getCreatedAt(),
      updatedAt: customer.getUpdatedAt(),
    };
  }

  private static toDomain(row: CustomerRow) {
    return Customer.reconstitute({
      id: new CustomerId(row.id),
      email: Email.create(row.email),
      firstName: row.firstName,
      lastName: row.lastName,
      isActive: row.isActive,
      phone: row.phone,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }
}
