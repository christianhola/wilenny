import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, Unique } from 'typeorm';

import { CatalogItemEntity } from 'src/modules/catalog/entities/catalog-item.entity';

@Entity({ name: 'catalogItemTool', schema: 'core' })
@Unique(['catalogItemId', 'toolName'])
export class CatalogItemToolEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  catalogItemId: string;

  @Column({ type: 'text' })
  toolName: string;

  @ManyToOne(() => CatalogItemEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'catalogItemId' })
  catalogItem: CatalogItemEntity;
}
