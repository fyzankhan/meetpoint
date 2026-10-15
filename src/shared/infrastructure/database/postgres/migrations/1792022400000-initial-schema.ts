import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1792022400000 implements MigrationInterface {
  readonly name = 'InitialSchema1792022400000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "products" (
        "id" uuid PRIMARY KEY NOT NULL,
        "name" varchar(255) NOT NULL,
        "description" text NOT NULL,
        "sku" varchar(100) NOT NULL,
        "price_amount" integer NOT NULL,
        "price_currency" varchar(3) DEFAULT 'USD' NOT NULL,
        "stock" integer DEFAULT 0 NOT NULL,
        "is_active" boolean DEFAULT true NOT NULL,
        "low_stock_threshold" integer DEFAULT 5 NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL,
        CONSTRAINT "products_sku_unique" UNIQUE("sku")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "customers" (
        "id" uuid PRIMARY KEY NOT NULL,
        "email" varchar(255) NOT NULL,
        "first_name" varchar(100) NOT NULL,
        "last_name" varchar(100) NOT NULL,
        "phone" varchar(20),
        "is_active" boolean DEFAULT true NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL,
        CONSTRAINT "customers_email_unique" UNIQUE("email")
      )
    `);
    await queryRunner.query(`
      CREATE TYPE "public"."order_status" AS ENUM('pending', 'confirmed', 'shipped', 'delivered', 'cancelled')
    `);
    await queryRunner.query(`
      CREATE TABLE "order_items" (
        "id" uuid PRIMARY KEY NOT NULL,
        "order_id" uuid NOT NULL,
        "product_id" uuid NOT NULL,
        "product_name" varchar NOT NULL,
        "unit_price_amount" integer NOT NULL,
        "unit_price_currency" varchar(3) DEFAULT 'USD' NOT NULL,
        "quantity" integer NOT NULL,
        "discount_amount" integer,
        "discount_currency" varchar(3),
        "created_at" timestamp DEFAULT now() NOT NULL
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "orders" (
        "id" uuid PRIMARY KEY NOT NULL,
        "customer_id" uuid NOT NULL,
        "status" "order_status" DEFAULT 'pending' NOT NULL,
        "total_amount" integer NOT NULL,
        "total_currency" varchar(3) DEFAULT 'USD' NOT NULL,
        "shipping_street" varchar,
        "shipping_city" varchar,
        "shipping_state" varchar,
        "shipping_zip_code" varchar,
        "shipping_country" varchar,
        "tracking_number" varchar,
        "notes" text,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL
      )
    `);
    await queryRunner.query(`
      ALTER TABLE "order_items" ADD CONSTRAINT "order_items_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action
    `);
    await queryRunner.query(`
      ALTER TABLE "order_items" ADD CONSTRAINT "order_items_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE no action ON UPDATE no action
    `);
    await queryRunner.query(`
      ALTER TABLE "orders" ADD CONSTRAINT "orders_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE no action ON UPDATE no action
    `);
    await queryRunner.query(`
      CREATE TYPE "public"."payment_status" AS ENUM('pending', 'processing', 'succeeded')
    `);
    await queryRunner.query(`
      CREATE TABLE "payments" (
        "id" uuid PRIMARY KEY NOT NULL,
        "order_id" uuid NOT NULL,
        "gateway_transaction_id" varchar,
        "status" "payment_status" DEFAULT 'pending' NOT NULL,
        "amount" integer NOT NULL,
        "currency" varchar(3) DEFAULT 'USD' NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL
      )
    `);
    await queryRunner.query(`
      ALTER TABLE "payments" ADD CONSTRAINT "payments_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action
    `);
  }

  down(): Promise<void> {
    return Promise.reject(
      new Error(
        'The baseline migration cannot be reverted automatically because doing so would delete application data.',
      ),
    );
  }
}
