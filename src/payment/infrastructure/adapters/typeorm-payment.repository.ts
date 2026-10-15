import { Injectable } from '@nestjs/common';
import { PaymentRepository } from '../../application/ports/payment.repository.port';
import { DataSource } from 'typeorm';
import { Payment } from '../../domain/entities/payment.entity';
import { PaymentRecord } from '../../../shared/infrastructure/database/postgres/entities';
import { UniqueId } from '../../../shared/domain/value-objects/unique-id.vo';
import { PaymentId } from '../../domain/value-objects/payment-id.vo';
import { Money } from '../../../shared/domain/value-objects/money.vo';
import { PaymentStatus } from '../../domain/value-objects/payment-status.vo';

@Injectable()
export class TypeOrmPaymentRepository implements PaymentRepository {
  constructor(private readonly db: DataSource) {}

  async save(payment: Payment): Promise<void> {
    const row = TypeOrmPaymentRepository.toPersistence(payment);
    await this.db
      .createQueryBuilder()
      .insert()
      .into(PaymentRecord)
      .values(row)
      .orUpdate(
        [
          'gateway_transaction_id',
          'status',
          'amount',
          'currency',
          'updated_at',
        ],
        ['id'],
      )
      .execute();
  }

  async findById(id: PaymentId): Promise<Payment | null> {
    const row = await this.db
      .getRepository(PaymentRecord)
      .findOneBy({ id: id.getValue() });
    return row ? TypeOrmPaymentRepository.toDomain(row) : null;
  }

  async findByOrderId(orderId: UniqueId): Promise<Payment | null> {
    const row = await this.db
      .getRepository(PaymentRecord)
      .findOneBy({ orderId: orderId.getValue() });
    return row ? TypeOrmPaymentRepository.toDomain(row) : null;
  }

  private static toDomain(row: PaymentRecord): Payment {
    return Payment.reconstitute({
      id: new PaymentId(row.id),
      orderId: row.orderId,
      amount: Money.create(row.amount / 100, row.currency),
      status: PaymentStatus.fromString(row.status),
      gatewayTransactionId: row.gatewayTransactionId,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  private static toPersistence(payment: Payment): PaymentRecord {
    return {
      id: payment.id.getValue(),
      orderId: payment.orderId,
      amount: payment.amount.toCents(),
      currency: payment.amount.getCurrency(),
      status: payment.status.getValue(),
      gatewayTransactionId: payment.gatewayTransactionId,
      createdAt: payment.createdAt,
      updatedAt: payment.updatedAt,
    };
  }
}
