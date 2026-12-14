import { FieldMetadataType } from '~/generated-metadata/graphql';
import type { EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import type { FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import type { ThemeColor } from 'twenty-ui/theme';

// Helpers compartidos de tarjeta para las vistas del bloque (7b-5).
// Resuelven qué datos muestra una tarjeta a partir de los metadatos:
// campo de selección por defecto (su primera opción), campo de correo o
// dominio, fecha más cercana y avatar. El tablero (7b-2) y el calendario
// (7b-4) conservan su lógica propia para no cambiar su comportamiento.

export const normalizeFieldName = (name: string) =>
  name.toLowerCase().replace(/[^a-z]/g, '');

const SYSTEM_FIELD_NAMES = new Set([
  'id',
  'createdat',
  'updatedat',
  'deletedat',
  'creationdate',
  'lastupdate',
]);

export const isSystemDateField = (field: FieldMetadataItem) =>
  SYSTEM_FIELD_NAMES.has(normalizeFieldName(field.name));

const isDateLike = (field: FieldMetadataItem) =>
  field.type === FieldMetadataType.DATE ||
  field.type === FieldMetadataType.DATE_TIME;

const isActive = (field: FieldMetadataItem) => field.isActive !== false;

export const getActiveFields = (objectItem: EnrichedObjectMetadataItem | null | undefined) =>
  objectItem?.fields.filter(isActive) ?? [];

export const getDefaultSelectField = (
  objectItem: EnrichedObjectMetadataItem | null | undefined,
) =>
  getActiveFields(objectItem).find(
    (field) =>
      field.type === FieldMetadataType.SELECT &&
      (field.options ?? []).some((option) => option.isActive !== false),
  ) ?? null;

export const getEmailDomainField = (
  objectItem: EnrichedObjectMetadataItem | null | undefined,
) =>
  getActiveFields(objectItem).find(
    (field) =>
      field.type === FieldMetadataType.EMAILS ||
      field.type === FieldMetadataType.LINKS,
  ) ?? null;

export const getNearestDateFields = (
  objectItem: EnrichedObjectMetadataItem | null | undefined,
) =>
  getActiveFields(objectItem).filter(
    (field) => !isSystemDateField(field) && isDateLike(field),
  );

export const getGalleryCardTitle = (
  record: Record<string, unknown>,
  fields: FieldMetadataItem[],
) => {
  const firstField = fields[0];
  if (!firstField) return '';
  const rawValue = record[firstField.name];
  return typeof rawValue === 'string' ? rawValue : '';
};

export const getGalleryCardSecondLine = (
  record: Record<string, unknown>,
  emailDomainField: FieldMetadataItem | null,
) => {
  if (!emailDomainField) return '';
  const rawValue = record[emailDomainField.name];
  if (
    emailDomainField.type === FieldMetadataType.LINKS &&
    typeof rawValue === 'object' &&
    rawValue !== null
  ) {
    const linkRecord = rawValue as Record<string, unknown>;
    const url =
      typeof linkRecord.primaryLinkUrl === 'string'
        ? linkRecord.primaryLinkUrl
        : '';
    if (!url) return '';
    try {
      return new URL(url.includes('://') ? url : `https://${url}`).hostname.replace(
        /^www\./,
        '',
      );
    } catch {
      return url
        .replace(/^https?:\/\//, '')
        .replace(/^www\./, '')
        .split('/')[0];
    }
  }
  return typeof rawValue === 'string' ? rawValue : '';
};

export const parseGalleryDateOnly = (value: unknown): string | null => {
  if (typeof value !== 'string') return null;
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[1]}-${match[2]}-${match[3]}` : null;
};

export const getNearestDateLine = (
  record: Record<string, unknown>,
  dateFields: FieldMetadataItem[],
) => {
  let best: { distance: number; text: string } | null = null;
  const today = Date.now();
  for (const field of dateFields) {
    const dateOnly = parseGalleryDateOnly(record[field.name]);
    if (!dateOnly) continue;
    const [year, month, day] = dateOnly.split('-').map(Number);
    if (!year || !month || !day) continue;
    const date = new Date(year, month - 1, day);
    const distance = Math.abs(date.getTime() - today);
    if (!best || distance < best.distance) {
      best = {
        distance,
        text: date.toLocaleDateString('en-GB', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }),
      };
    }
  }
  return best?.text ?? '';
};

export const getGalleryCardBandColorName = (
  record: Record<string, unknown>,
  selectField: FieldMetadataItem | null,
): ThemeColor | null => {
  if (!selectField) return null;
  const rawValue = record[selectField.name];
  let optionValue: string | null = null;
  if (typeof rawValue === 'string') {
    optionValue = rawValue;
  } else if (
    typeof rawValue === 'object' &&
    rawValue !== null &&
    typeof (rawValue as Record<string, unknown>).value === 'string'
  ) {
    optionValue = (rawValue as Record<string, unknown>).value as string;
  }
  if (!optionValue) return null;
  const option = (selectField.options ?? []).find(
    (candidate) => candidate.value === optionValue,
  );
  return option?.color ?? null;
};

export const initialsOfName = (text: string) =>
  text
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
