import { Injectable } from '@nestjs/common';
import {
  ProductFilters,
  ProductRepository,
} from '../../../product/application/ports/product.repository.port';
import { DataSource } from 'typeorm';
import { Product } from '../../../product/domain/entities/product.entity';
import { ProductRecord } from '../../../shared/infrastructure/database/postgres/entities';
import { ProductId } from '../../../product/domain/value-objects/product-id.vo';
import { Sku } from '../../../product/domain/value-objects/sku.vo';
import { Money } from '../../../shared/domain/value-objects/money.vo';

@Injectable()
export class TypeOrmProductRepository implements ProductRepository {
  constructor(private readonly db: DataSource) {}

  async save(product: Product): Promise<void> {
    const row = TypeOrmProductRepository.toPersistence(product);
    await this.db
      .createQueryBuilder()
      .insert()
      .into(ProductRecord)
      .values(row)
      .orUpdate(
        [
          'name',
          'description',
          'sku',
          'price_amount',
          'price_currency',
          'stock',
          'is_active',
          'low_stock_threshold',
          'updated_at',
        ],
        ['id'],
      )
      .execute();
  }

  async findById(id: ProductId): Promise<Product | null> {
    const row = await this.db
      .getRepository(ProductRecord)
      .findOneBy({ id: id.getValue() });
    return row ? TypeOrmProductRepository.toDomain(row) : null;
  }

  async findBySku(sku: Sku): Promise<Product | null> {
    const row = await this.db
      .getRepository(ProductRecord)
      .findOneBy({ sku: sku.getValue() });
    return row ? TypeOrmProductRepository.toDomain(row) : null;
  }

  async findByName(name: string): Promise<Product | null> {
    const row = await this.db.getRepository(ProductRecord).findOneBy({ name });
    return row ? TypeOrmProductRepository.toDomain(row) : null;
  }

  async delete(id: ProductId): Promise<void> {
    await this.db.getRepository(ProductRecord).delete({ id: id.getValue() });
  }

  async findAll(filters: ProductFilters): Promise<Product[]> {
    const query = this.db
      .getRepository(ProductRecord)
      .createQueryBuilder('product');
    if (filters?.isActive !== undefined)
      query.andWhere('product.isActive = :isActive', {
        isActive: filters.isActive,
      });
    if (filters?.minPrice !== undefined)
      query.andWhere('product.priceAmount >= :minPrice', {
        minPrice: Math.round(filters.minPrice * 100),
      });
    if (filters?.maxPrice !== undefined)
      query.andWhere('product.priceAmount <= :maxPrice', {
        maxPrice: Math.round(filters.maxPrice * 100),
      });
    return (await query.getMany()).map((row) =>
      TypeOrmProductRepository.toDomain(row),
    );
  }

  private static toPersistence(product: Product): ProductRecord {
    return {
      id: product.id.getValue(),
      name: product.name,
      description: product.description,
      sku: product.sku.getValue(),
      priceAmount: product.price.toCents(),
      priceCurrency: product.price.getCurrency(),
      stock: product.stock,
      isActive: product.isActive,
      lowStockThreshold: product.lowStockThreshold,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
    };
  }

  private static toDomain(row: ProductRecord): Product {
    return Product.reconstitute({
      id: new ProductId(row.id),
      name: row.name,
      description: row.description,
      sku: Sku.create(row.sku),
      price: Money.create(row.priceAmount / 100, row.priceCurrency),
      stock: row.stock,
      isActive: row.isActive,
      lowStockThreshold: row.lowStockThreshold,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }
}
