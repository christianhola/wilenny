import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity({ name: 'catalogItem', schema: 'core' })
@Index('IDX_catalogItem_slug', ['slug'], { unique: true })
export class CatalogItemEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', nullable: false, unique: true })
  slug: string;

  @Column({ type: 'varchar', nullable: false })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'varchar', nullable: false, default: 'skill' })
  type: string;

  @Column({ type: 'varchar', nullable: true })
  category: string | null;

  @Column({ type: 'varchar', nullable: false, default: 'Comunidad' })
  publisherName: string;

  @Column({ type: 'varchar', nullable: true })
  publisherDomain: string | null;

  @Column({ type: 'varchar', nullable: true })
  iconUrl: string | null;

  @Column({ type: 'varchar', nullable: true })
  sourceRepo: string | null;

  @Column({ type: 'varchar', nullable: true })
  sourcePath: string | null;

  @Column({ type: 'varchar', nullable: true })
  sourceRef: string | null;

  @Column({ type: 'varchar', nullable: true })
  commitSha: string | null;

  @Column({ type: 'jsonb', nullable: true })
  manifestJson: any;

  @Column({ type: 'boolean', nullable: false, default: false })
  verified: boolean;

  @Column({ type: 'varchar', nullable: false, default: 'none' })
  verificationMethod: string;

  @Column({ type: 'timestamptz', nullable: true })
  verifiedAt: Date | null;

  @Column({ type: 'varchar', nullable: false, default: 'active' })
  status: string;

  @Column({ type: 'float', nullable: false, default: 0 })
  trendingScore: number;

  @Column({ type: 'integer', nullable: false, default: 0 })
  installCount: number;

  @Column({ type: 'varchar', nullable: false, default: 'none' })
  authType: string;

  @Column({ type: 'varchar', nullable: true })
  installCommand: string | null;

  @Column({ type: 'text', nullable: true })
  rawMarkdown: string | null;

  @Column({ type: 'integer', nullable: false, default: 0 })
  starsCount: number;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}