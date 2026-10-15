import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { ProductsController } from './presentation/product.controller';
import { PRODUCT_REPOSITORY } from './application/ports/product.repository.port';
import { TypeOrmProductRepository } from './infrastructure/adapters/typeorm-product.repository';
import { CommandHandlers } from './application';
import { QueryHandlers } from './application/queries/handlers';
import { ConfigService } from '@nestjs/config';
import { MongoProductRepository } from './infrastructure/adapters/mongo-product.repository';

@Module({
  imports: [CqrsModule],
  exports: [PRODUCT_REPOSITORY],
  controllers: [ProductsController],
  providers: [
    ...CommandHandlers,
    ...QueryHandlers,
    TypeOrmProductRepository,
    MongoProductRepository,
    {
      provide: PRODUCT_REPOSITORY,
      useFactory: (
        configService: ConfigService,
        mongoRepo: MongoProductRepository,
        typeormRepo: TypeOrmProductRepository,
      ) => {
        return configService.get('DATABASE') === 'mongodb'
          ? mongoRepo
          : typeormRepo;
      },
      inject: [ConfigService, MongoProductRepository, TypeOrmProductRepository],
    },
  ],
})
export class ProductModule {}
