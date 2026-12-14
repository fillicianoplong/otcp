import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router';

import { CatalogArtImage } from '../catalog/CatalogArtImage.tsx';
import { useCardCatalog } from '../catalog/useCardCatalog.ts';
import { buildSearchCardDetailPath } from '../catalog/searchCardLinks.ts';
import { useCollectionData } from './CollectionDataContext.tsx';
import type { CollectionItem } from '../collectionStore/index.ts';
import type { YugiohCard } from '../shared/schema/card.ts';
import { ColumnHeader } from '../ui/ColumnHeader.tsx';
import {
  tableBodyClass,
  tableCellClass,
  tableClass,
  tableHeadClass,
  tableWrapClass,
} from '../ui/classes.ts';
import { orderedVisibleTableColumns, type TableColumn } from '../ui/tableColumns.ts';
import { useTableColumnSetup } from '../ui/useTableColumnVisibility.ts';
import { EditableUsdCell } from '../dataTable/EditableUsdCell.tsx';
import { collectionConditionLabel, collectionMarketCell } from './collectionRowCells.ts';
import { ListRowCompactIcons } from '../catalog/ListRowCompactIcons.tsx';

const COLLECTION_COLUMNS: readonly TableColumn[] = [
  { id: 'name', label: 'Name', locked: true },
  { id: 'qty', label: 'Qty' },
  { id: 'set', label: 'Set' },
  { id: 'rarity', label: 'Rarity' },
  { id: 'condition', label: 'Condition' },
  { id: 'purchase', label: 'Purchase price' },
  { id: 'market', label: 'Market price' },
];

function cellForColumn(
  columnId: string,
  item: CollectionItem,
  card: YugiohCard | undefined,
  onPurchasePriceChange: (itemId: string, value: number | null) => void,
): ReactNode {
  switch (columnId) {
    case 'name':
      return card?.name ?? `Card #${item.cardId}`;
    case 'qty':
      return String(item.quantity);
    case 'set':
      return item.setCode;
    case 'rarity':
      return item.rarity;
    case 'condition':
      return collectionConditionLabel(item.condition);
    case 'purchase':
      return (
        <EditableUsdCell
          value={item.purchasePrice}
          label="Purchase price"
          onCommit={(value) => onPurchasePriceChange(item.id, value)}
        />
      );
    case 'market':
      return collectionMarketCell(card);
    default:
      return '—';
  }
}

function CollectionCompactRow({ item, card }: { item: CollectionItem; card: YugiohCard | undefined }) {
  const name = card?.name ?? `Card #${item.cardId}`;
  const detailPath = buildSearchCardDetailPath(item.cardId, {});

  return (
    <li className="border-b border-edge py-2 last:border-b-0">
      <Link
        to={detailPath}
        className="flex items-center gap-3 text-heading"
        aria-label={`${name}, quantity ${item.quantity}`}
      >
        {card ? (
          <CatalogArtImage card={card} imageId={card.id} size="small" className="h-14 w-10 shrink-0" />
        ) : (
          <div className="h-14 w-10 shrink-0 rounded-sm bg-surface-2" aria-hidden />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{name}</p>
          {card ? <ListRowCompactIcons card={card} /> : null}
          <p className="text-xs text-text-2">
            ×{item.quantity} · {item.setCode} · {item.rarity}
          </p>
        </div>
      </Link>
    </li>
  );
}

export function CollectionItemsTable() {
  const catalog = useCardCatalog();
  const { items, updateItem } = useCollectionData();
  const onPurchasePriceChange = (itemId: string, value: number | null) => {
    void updateItem(itemId, { purchasePrice: value });
  };
  const { visibility, order, setVisibility, setOrder } = useTableColumnSetup(
    'collection',
    COLLECTION_COLUMNS,
  );
  const shown = orderedVisibleTableColumns(COLLECTION_COLUMNS, visibility, order);

  const byId = useMemo(() => {
    if (catalog.state.status !== 'ready') return new Map<number, YugiohCard>();
    return new Map(catalog.state.cards.map((card) => [card.id, card] as const));
  }, [catalog.state]);

  if (items.length === 0) {
    return (
      <div className="flex flex-col gap-2">
        <div className={tableWrapClass}>
          <table aria-label="Collection" className={tableClass}>
            <thead className={tableHeadClass}>
              <tr>
                {shown.map((column) => (
                  <ColumnHeader
                    key={column.id}
                    column={column}
                    columns={COLLECTION_COLUMNS}
                    visibility={visibility}
                    order={order}
                    onVisibilityChange={setVisibility}
                    onOrderChange={setOrder}
                  />
                ))}
              </tr>
            </thead>
            <tbody className={tableBodyClass}>
              <tr>
                <td
                  colSpan={Math.max(shown.length, 1)}
                  className={`${tableCellClass} text-text-2`}
                >
                  Nothing in your collection yet.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <ul className="md:hidden divide-y divide-edge rounded-md border border-edge px-3">
        {items.map((item) => (
          <CollectionCompactRow key={item.id} item={item} card={byId.get(item.cardId)} />
        ))}
      </ul>
      <div className={`${tableWrapClass} max-md:hidden`}>
        <table aria-label="Collection" className={tableClass}>
          <thead className={tableHeadClass}>
            <tr>
              {shown.map((column) => (
                <ColumnHeader
                  key={column.id}
                  column={column}
                  columns={COLLECTION_COLUMNS}
                  visibility={visibility}
                  order={order}
                  onVisibilityChange={setVisibility}
                  onOrderChange={setOrder}
                />
              ))}
            </tr>
          </thead>
          <tbody className={tableBodyClass}>
            {items.map((item) => {
              const card = byId.get(item.cardId);
              return (
                <tr key={item.id}>
                  {shown.map((column) => (
                    <td key={column.id} className={tableCellClass}>
                      {column.id === 'name' && card ? (
                        <Link
                          to={buildSearchCardDetailPath(item.cardId, {})}
                          className="font-medium text-heading hover:underline"
                        >
                          {card.name}
                        </Link>
                      ) : (
                        cellForColumn(column.id, item, card, onPurchasePriceChange)
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}