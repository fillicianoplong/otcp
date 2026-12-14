import { useMemo, type ReactNode } from 'react';
import { Link } from 'react-router';

import { CatalogArtImage } from '../catalog/CatalogArtImage.tsx';
import { ListRowCompactIcons } from '../catalog/ListRowCompactIcons.tsx';
import { buildSearchCardDetailPath } from '../catalog/searchCardLinks.ts';
import { useCardCatalog } from '../catalog/useCardCatalog.ts';
import { collectionMarketCell } from '../collection/collectionRowCells.ts';
import { EditableNoteCell } from '../dataTable/EditableNoteCell.tsx';
import { ItemConditionSelect } from '../collection/ItemConditionSelect.tsx';
import { ItemVariantFlags } from '../collection/ItemVariantFlags.tsx';
import type { WantListItemUpdate } from '../wantListStore/types.ts';
import { EditableUsdCell } from '../dataTable/EditableUsdCell.tsx';
import type { YugiohCard } from '../shared/schema/card.ts';
import { CheckOffListItemButton } from './CheckOffListItemButton.tsx';
import { Button } from '../ui/Button.tsx';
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
import type { GuestWantList, WantListItem } from '../wantListStore/types.ts';

const LIST_ITEM_COLUMNS: readonly TableColumn[] = [
  { id: 'name', label: 'Name', locked: true },
  { id: 'qty', label: 'Qty' },
  { id: 'set', label: 'Set' },
  { id: 'rarity', label: 'Rarity' },
  { id: 'purchase', label: 'Purchase price' },
  { id: 'myValue', label: 'My value', defaultVisible: false },
  { id: 'market', label: 'Market price' },
  { id: 'condition', label: 'Condition', defaultVisible: false },
  { id: 'note', label: 'Note', defaultVisible: false },
  { id: 'variants', label: 'Variants', defaultVisible: false },
];

function cellForColumn(
  columnId: string,
  item: WantListItem,
  card: YugiohCard | undefined,
  onPatch: (itemId: string, patch: WantListItemUpdate) => void,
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
      return (
        <ItemConditionSelect
          value={item.condition}
          label="Condition"
          onChange={(next) => onPatch(item.id, { condition: next })}
        />
      );
    case 'purchase':
      return (
        <EditableUsdCell
          value={item.purchasePrice}
          label="Purchase price"
          onCommit={(value) => onPatch(item.id, { purchasePrice: value })}
        />
      );
    case 'myValue':
      return (
        <EditableUsdCell
          value={item.myValue}
          label="My value"
          onCommit={(value) => onPatch(item.id, { myValue: value })}
        />
      );
    case 'market':
      return collectionMarketCell(card);
    case 'note':
      return (
        <EditableNoteCell
          value={item.note}
          label="Note"
          onCommit={(value) => onPatch(item.id, { note: value })}
        />
      );
    case 'variants':
      return <ItemVariantFlags item={item} onChange={(patch) => onPatch(item.id, patch)} />;
    default:
      return '—';
  }
}

type ListItemsTableProps = {
  list: GuestWantList;
  onRemoveItem: (itemId: string) => void;
  onUpdateItem: (itemId: string, patch: WantListItemUpdate) => void | Promise<void>;
  onCheckOff: (
    itemId: string,
    options: { addToCollection: boolean; copyPurchasePrice: boolean },
  ) => void | Promise<void>;
};

export function ListItemsTable({
  list,
  onRemoveItem,
  onUpdateItem,
  onCheckOff,
}: ListItemsTableProps) {
  const onPatch = (itemId: string, patch: WantListItemUpdate) => {
    void onUpdateItem(itemId, patch);
  };
  const catalog = useCardCatalog();
  const items = useMemo(
    () => list.items.filter((item) => !item.acquiredAt),
    [list],
  );
  const { visibility, order, setVisibility, setOrder } = useTableColumnSetup(
    `list:${list.id}`,
    LIST_ITEM_COLUMNS,
  );
  const shown = orderedVisibleTableColumns(LIST_ITEM_COLUMNS, visibility, order);

  const byId = useMemo(() => {
    if (catalog.state.status !== 'ready') return new Map<number, YugiohCard>();
    return new Map(catalog.state.cards.map((card) => [card.id, card] as const));
  }, [catalog.state]);

  if (items.length === 0) {
    return (
      <div className={tableWrapClass}>
        <table aria-label="Want list items" className={tableClass}>
          <thead className={tableHeadClass}>
            <tr>
              {shown.map((column) => (
                <ColumnHeader
                  key={column.id}
                  column={column}
                  columns={LIST_ITEM_COLUMNS}
                  visibility={visibility}
                  order={order}
                  onVisibilityChange={setVisibility}
                  onOrderChange={setOrder}
                />
              ))}
              <th scope="col" className={`${tableCellClass} w-0`}>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className={tableBodyClass}>
            <tr>
              <td
                colSpan={Math.max(shown.length, 1) + 1}
                className={`${tableCellClass} text-text-2`}
              >
                No cards on this list yet. Add cards from search on the left.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <ul className="md:hidden divide-y divide-edge rounded-md border border-edge px-3">
        {items.map((item) => {
          const card = byId.get(item.cardId);
          const name = card?.name ?? `Card #${item.cardId}`;
          return (
            <li key={item.id} className="flex items-center gap-2 py-2">
              <Link
                to={buildSearchCardDetailPath(item.cardId, {})}
                className="flex min-w-0 flex-1 items-center gap-3"
              >
                {card ? (
                  <CatalogArtImage
                    card={card}
                    imageId={card.id}
                    size="small"
                    className="h-14 w-10 shrink-0"
                  />
                ) : null}
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-heading">{name}</p>
                  {card ? <ListRowCompactIcons card={card} /> : null}
                  <p className="text-xs text-text-2">
                    ×{item.quantity} · {item.setCode}
                  </p>
                </div>
              </Link>
              <div className="flex shrink-0 flex-col gap-1">
                <CheckOffListItemButton
                  cardName={name}
                  hasPurchasePrice={item.purchasePrice != null}
                  onCheckOff={(options) => onCheckOff(item.id, options)}
                />
                <Button
                  type="button"
                  variant="secondary"
                  aria-label={`Remove ${name} from list`}
                  onClick={() => onRemoveItem(item.id)}
                >
                  Remove
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      <div className={`${tableWrapClass} max-md:hidden`}>
        <table aria-label="Want list items" className={tableClass}>
          <thead className={tableHeadClass}>
            <tr>
              {shown.map((column) => (
                <ColumnHeader
                  key={column.id}
                  column={column}
                  columns={LIST_ITEM_COLUMNS}
                  visibility={visibility}
                  order={order}
                  onVisibilityChange={setVisibility}
                  onOrderChange={setOrder}
                />
              ))}
              <th scope="col" className={`${tableCellClass} w-0`}>
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className={tableBodyClass}>
            {items.map((item) => {
              const card = byId.get(item.cardId);
              const name = card?.name ?? `Card #${item.cardId}`;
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
                        cellForColumn(column.id, item, card, onPatch)
                      )}
                    </td>
                  ))}
                  <td className={tableCellClass}>
                    <div className="flex flex-wrap gap-2">
                      <CheckOffListItemButton
                        cardName={name}
                        hasPurchasePrice={item.purchasePrice != null}
                        onCheckOff={(options) => onCheckOff(item.id, options)}
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        aria-label={`Remove ${name} from list`}
                        onClick={() => onRemoveItem(item.id)}
                      >
                        Remove
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}