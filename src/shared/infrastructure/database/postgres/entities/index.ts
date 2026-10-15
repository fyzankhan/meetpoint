import { ProductRecord } from './product.entity';
import { CustomerRecord } from './customer.entity';
import { OrderRecord } from './order.entity';
import { OrderItemRecord } from './order-item.entity';
import { PaymentRecord } from './payment.entity';

export { ProductRecord };
export { CustomerRecord };
export { OrderRecord };
export { OrderItemRecord };
export { PaymentRecord };

export const postgresEntities = [
  ProductRecord,
  CustomerRecord,
  OrderRecord,
  OrderItemRecord,
  PaymentRecord,
];
