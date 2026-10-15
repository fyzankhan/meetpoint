import { Column, Entity, PrimaryColumn, ManyToOne, JoinColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { OrderRecord } from './order.entity';

@Entity('payments')
export class PaymentRecord {
  @PrimaryColumn('uuid', {
    name: 'id',
    primaryKeyConstraintName: 'payments_pkey',
  })
  id: string;

  @Column('uuid', { name: 'order_id' })
  orderId: string;

  @Column('varchar', { name: 'gateway_transaction_id', nullable: true })
  gatewayTransactionId: string | null;

  @Column('enum', {
    name: 'status',
    default: 'pending',
    enum: ['pending', 'processing', 'succeeded'],
    enumName: 'payment_status',
  })
  status: string;

  @Column('integer', { name: 'amount' })
  amount: number;

  @Column('varchar', { name: 'currency', length: 3, default: 'USD' })
  currency: string;

  @Column('timestamp', { name: 'created_at', default: () => 'now()' })
  createdAt: Date;

  @Column('timestamp', { name: 'updated_at', default: () => 'now()' })
  updatedAt: Date;

  @ManyToOne(() => OrderRecord, {
    nullable: false,
    onDelete: 'NO ACTION',
    onUpdate: 'NO ACTION',
  })
  @JoinColumn({
    name: 'order_id',
    foreignKeyConstraintName: 'payments_order_id_orders_id_fk',
  })
  order?: Relation<OrderRecord>;
}
