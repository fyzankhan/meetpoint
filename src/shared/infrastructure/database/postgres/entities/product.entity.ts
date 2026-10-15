import { Column, Entity, PrimaryColumn, Unique } from 'typeorm';

@Entity('products')
@Unique('products_sku_unique', ['sku'])
export class ProductRecord {
  @PrimaryColumn('uuid', {
    name: 'id',
    primaryKeyConstraintName: 'products_pkey',
  })
  id: string;

  @Column('varchar', { name: 'name', length: 255 })
  name: string;

  @Column('text', { name: 'description' })
  description: string;

  @Column('varchar', { name: 'sku', length: 100 })
  sku: string;

  @Column('integer', { name: 'price_amount' })
  priceAmount: number;

  @Column('varchar', { name: 'price_currency', length: 3, default: 'USD' })
  priceCurrency: string;

  @Column('integer', { name: 'stock', default: 0 })
  stock: number;

  @Column('boolean', { name: 'is_active', default: true })
  isActive: boolean;

  @Column('integer', { name: 'low_stock_threshold', default: 5 })
  lowStockThreshold: number;

  @Column('timestamp', { name: 'created_at', default: () => 'now()' })
  createdAt: Date;

  @Column('timestamp', { name: 'updated_at', default: () => 'now()' })
  updatedAt: Date;
}
