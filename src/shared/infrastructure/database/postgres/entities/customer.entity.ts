import { Column, Entity, PrimaryColumn, Unique } from 'typeorm';

@Entity('customers')
@Unique('customers_email_unique', ['email'])
export class CustomerRecord {
  @PrimaryColumn('uuid', {
    name: 'id',
    primaryKeyConstraintName: 'customers_pkey',
  })
  id: string;

  @Column('varchar', { name: 'email', length: 255 })
  email: string;

  @Column('varchar', { name: 'first_name', length: 100 })
  firstName: string;

  @Column('varchar', { name: 'last_name', length: 100 })
  lastName: string;

  @Column('varchar', { name: 'phone', length: 20, nullable: true })
  phone: string | null;

  @Column('boolean', { name: 'is_active', default: true })
  isActive: boolean;

  @Column('timestamp', { name: 'created_at', default: () => 'now()' })
  createdAt: Date;

  @Column('timestamp', { name: 'updated_at', default: () => 'now()' })
  updatedAt: Date;
}
