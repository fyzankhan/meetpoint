import {
  Column,
  Entity,
  PrimaryColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import type { Relation } from 'typeorm';
import { CustomerRecord } from './customer.entity';
import { OrderItemRecord } from './order-item.entity';

@Entity('orders')
export class OrderRecord {
  @PrimaryColumn('uuid', {
    name: 'id',
    primaryKeyConstraintName: 'orders_pkey',
  })
  id: string;

  @Column('uuid', { name: 'customer_id' })
  customerId: string;

  @Column('enum', {
    name: 'status',
    default: 'pending',
    enum: ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'],
    enumName: 'order_status',
  })
  status: string;

  @Column('integer', { name: 'total_amount' })
  totalAmount: number;

  @Column('varchar', { name: 'total_currency', length: 3, default: 'USD' })
  totalCurrency: string;

  @Column('varchar', { name: 'shipping_street', nullable: true })
  shippingStreet: string | null;

  @Column('varchar', { name: 'shipping_city', nullable: true })
  shippingCity: string | null;

  @Column('varchar', { name: 'shipping_state', nullable: true })
  shippingState: string | null;

  @Column('varchar', { name: 'shipping_zip_code', nullable: true })
  shippingZipCode: string | null;

  @Column('varchar', { name: 'shipping_country', nullable: true })
  shippingCountry: string | null;

  @Column('varchar', { name: 'tracking_number', nullable: true })
  trackingNumber: string | null;

  @Column('text', { name: 'notes', nullable: true })
  notes: string | null;

  @Column('timestamp', { name: 'created_at', default: () => 'now()' })
  createdAt: Date;

  @Column('timestamp', { name: 'updated_at', default: () => 'now()' })
  updatedAt: Date;

  @ManyToOne(() => CustomerRecord, {
    nullable: false,
    onDelete: 'NO ACTION',
    onUpdate: 'NO ACTION',
  })
  @JoinColumn({
    name: 'customer_id',
    foreignKeyConstraintName: 'orders_customer_id_customers_id_fk',
  })
  customer?: Relation<CustomerRecord>;

  @OneToMany(() => OrderItemRecord, (item) => item.order)
  items?: OrderItemRecord[];
}
