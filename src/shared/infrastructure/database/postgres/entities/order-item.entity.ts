import { Column, Entity, PrimaryColumn, ManyToOne, JoinColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { OrderRecord } from './order.entity';
import { ProductRecord } from './product.entity';

@Entity('order_items')
export class OrderItemRecord {
  @PrimaryColumn('uuid', {
    name: 'id',
    primaryKeyConstraintName: 'order_items_pkey',
  })
  id: string;

  @Column('uuid', { name: 'order_id' })
  orderId: string;

  @Column('uuid', { name: 'product_id' })
  productId: string;

  @Column('varchar', { name: 'product_name' })
  productName: string;

  @Column('integer', { name: 'unit_price_amount' })
  unitPriceAmount: number;

  @Column('varchar', { name: 'unit_price_currency', length: 3, default: 'USD' })
  unitPriceCurrency: string;

  @Column('integer', { name: 'quantity' })
  quantity: number;

  @Column('integer', { name: 'discount_amount', nullable: true })
  discountAmount: number | null;

  @Column('varchar', { name: 'discount_currency', length: 3, nullable: true })
  discountCurrency: string | null;

  @Column('timestamp', { name: 'created_at', default: () => 'now()' })
  createdAt: Date;

  @ManyToOne(() => OrderRecord, (order) => order.items, {
    nullable: false,
    onDelete: 'NO ACTION',
    onUpdate: 'NO ACTION',
  })
  @JoinColumn({
    name: 'order_id',
    foreignKeyConstraintName: 'order_items_order_id_orders_id_fk',
  })
  order?: Relation<OrderRecord>;

  @ManyToOne(() => ProductRecord, {
    nullable: false,
    onDelete: 'NO ACTION',
    onUpdate: 'NO ACTION',
  })
  @JoinColumn({
    name: 'product_id',
    foreignKeyConstraintName: 'order_items_product_id_products_id_fk',
  })
  product?: Relation<ProductRecord>;
}
