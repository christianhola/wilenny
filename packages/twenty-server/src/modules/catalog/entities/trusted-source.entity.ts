import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity({ name: 'trustedSource', schema: 'core' })
@Index('IDX_trustedSource_slug', ['slug'], { unique: true })
export class TrustedSourceEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', nullable: false, unique: true })
  slug: string;

  @Column({ type: 'varchar', nullable: false })
  providerName: string;

  @Column({ type: 'varchar', nullable: false })
  githubOwner: string;

  @Column({ type: 'varchar', nullable: true })
  officialDomain: string | null;

  @Column({ type: 'varchar', nullable: true })
  logoUrl: string | null;

  @Column({ type: 'boolean', nullable: false, default: false })
  defaultVerified: boolean;

  @Column({ type: 'boolean', nullable: false, default: true })
  enabled: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}