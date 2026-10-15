import { Injectable } from '@nestjs/common';
import { OrderRepositoryPort } from '../../application/ports/order.repository.port';
import { DataSource } from 'typeorm';
import { Order } from '../../domain/entities/order.entity';
import {
  OrderRecord,
  OrderItemRecord,
} from '../../../shared/infrastructure/database/postgres/entities';
import { OrderItem } from '../../domain/entities/order-item.entity';
import { Money } from '../../../shared/domain/value-objects/money.vo';
import { UniqueId } from '../../../shared/domain/value-objects/unique-id.vo';
import { ShippingAddress } from '../../domain/value-objects/shipping-address.vo';
import { OrderId } from '../../domain/value-objects/order-id.vo';
import { OrderStatus } from '../../domain/value-objects/order-status.vo';

@Injectable()
export class TypeOrmOrderRepository implements OrderRepositoryPort {
  constructor(private readonly db: DataSource) {}

  async save(order: Order): Promise<void> {
    const row = TypeOrmOrderRepository.toOrderPersistence(order);
    const items = order.items.map((item) =>
      TypeOrmOrderRepository.toItemPersistence(item, order.id.getValue()),
    );
    await this.db.transaction(async (manager) => {
      await manager
        .createQueryBuilder()
        .insert()
        .into(OrderRecord)
        .values(row)
        .orUpdate(
          [
            'status',
            'total_amount',
            'total_currency',
            'shipping_street',
            'shipping_city',
            'shipping_state',
            'shipping_zip_code',
            'shipping_country',
            'tracking_number',
            'notes',
            'updated_at',
          ],
          ['id'],
        )
        .execute();
      if (items.length > 0) {
        await manager
          .createQueryBuilder()
          .insert()
          .into(OrderItemRecord)
          .values(items)
          .orUpdate(
            [
              'product_name',
              'unit_price_amount',
              'unit_price_currency',
              'quantity',
              'discount_amount',
              'discount_currency',
            ],
            ['id'],
          )
          .execute();
      }
      const deletion = manager
        .createQueryBuilder()
        .delete()
        .from(OrderItemRecord)
        .where('order_id = :orderId', { orderId: row.id });
      if (items.length > 0)
        deletion.andWhere('id NOT IN (:...ids)', {
          ids: items.map((item) => item.id),
        });
      await deletion.execute();
    });
  }

  async findById(id: OrderId): Promise<Order | null> {
    const row = await this.db
      .getRepository(OrderRecord)
      .findOne({ where: { id: id.getValue() }, relations: { items: true } });
    return row ? TypeOrmOrderRepository.toDomain(row, row.items ?? []) : null;
  }

  async findByCustomerId(customerId: string): Promise<Order[]> {
    const rows = await this.db
      .getRepository(OrderRecord)
      .find({ where: { customerId }, relations: { items: true } });
    return rows.map((row) =>
      TypeOrmOrderRepository.toDomain(row, row.items ?? []),
    );
  }

  async findAll(): Promise<Order[]> {
    const rows = await this.db
      .getRepository(OrderRecord)
      .find({ relations: { items: true } });
    return rows.map((row) =>
      TypeOrmOrderRepository.toDomain(row, row.items ?? []),
    );
  }

  async delete(id: OrderId): Promise<void> {
    await this.db.transaction(async (manager) => {
      await manager.delete(OrderItemRecord, { orderId: id.getValue() });
      await manager.delete(OrderRecord, { id: id.getValue() });
    });
  }

  private static toOrderPersistence(order: Order): OrderRecord {
    const total = order.getTotal();

    return {
      id: order.id.getValue(),
      customerId: order.customerId,
      status: order.status.getValue(),
      totalAmount: total.toCents(),
      totalCurrency: total.getCurrency(),
      shippingStreet: order.shippingAddress.street,
      shippingCity: order.shippingAddress.city,
      shippingState: order.shippingAddress.state,
      shippingZipCode: order.shippingAddress.zipCode,
      shippingCountry: order.shippingAddress.country,
      trackingNumber: order.trackingNumber,
      notes: order.notes,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
    };
  }

  private static toItemPersistence(
    item: OrderItem,
    orderId: string,
  ): OrderItemRecord {
    return {
      id: item.getId().getValue(),
      orderId,
      productId: item.productId,
      productName: item.productName,
      unitPriceAmount: item.unitPrice.toCents(),
      unitPriceCurrency: item.unitPrice.getCurrency(),
      quantity: item.quantity,
      discountAmount: item.discount?.toCents() ?? null,
      discountCurrency: item.discount?.getCurrency() ?? null,
      createdAt: new Date(),
    };
  }

  private static toDomain(
    orderRow: OrderRecord,
    itemRows: OrderItemRecord[],
  ): Order {
    const items = itemRows.map((row) => {
      const discount =
        row.discountAmount !== null && row.discountCurrency !== null
          ? Money.create(row.discountAmount / 100, row.discountCurrency)
          : null;

      return OrderItem.reconstitute({
        id: new UniqueId(row.id),
        productId: row.productId,
        productName: row.productName,
        unitPrice: Money.create(
          row.unitPriceAmount / 100,
          row.unitPriceCurrency,
        ),
        quantity: row.quantity,
        discount,
      });
    });

    const shippingAddress = ShippingAddress.create({
      street: orderRow.shippingStreet ?? '',
      city: orderRow.shippingCity ?? '',
      state: orderRow.shippingState ?? '',
      zipCode: orderRow.shippingZipCode ?? '',
      country: orderRow.shippingCountry ?? '',
    });

    return Order.reconstitute({
      id: new OrderId(orderRow.id),
      customerId: orderRow.customerId,
      status: OrderStatus.fromString(orderRow.status),
      items,
      shippingAddress,
      trackingNumber: orderRow.trackingNumber,
      notes: orderRow.notes,
      createdAt: orderRow.createdAt,
      updatedAt: orderRow.updatedAt,
    });
  }
}
