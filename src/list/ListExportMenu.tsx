import {
  encodeMassEntry,
  encodePlainTextDeck,
  wantListItemsToExportLists,
  type ExportCardLookup,
} from '../exportCodec/index.ts';
import { copyTextToClipboard } from '../exportCodec/copyText.ts';
import type { WantListItem } from '../wantListStore/types.ts';
import { Menu } from '../ui/Menu.tsx';

export function ListExportMenu({
  items,
  lookup,
  onStatus,
}: {
  items: readonly WantListItem[];
  lookup: ExportCardLookup;
  onStatus: (message: string, tone: 'ok' | 'refuse') => void;
}) {
  const lists = wantListItemsToExportLists(items);
  const announce = (message: string) => onStatus(message, 'ok');
  const refuse = (message: string) => onStatus(message, 'refuse');

  const copyExport = async (label: string, text: string) => {
    if (!text.trim()) {
      refuse('The list is empty.');
      return;
    }
    const copied = await copyTextToClipboard(text);
    if (!copied) {
      refuse('Could not copy to the clipboard.');
      return;
    }
    announce(`Copied ${label} to the clipboard.`);
  };

  return (
    <Menu
      label="Export list"
      trigger="Export"
      triggerClassName="inline-flex h-control items-center rounded-md border border-border bg-surface px-control-x text-sm font-medium text-heading"
      align="end"
      items={[
        {
          key: 'mass',
          label: 'Copy TCGplayer Mass Entry',
          onSelect: () => {
            void copyExport('Mass Entry', encodeMassEntry(lists, lookup));
          },
        },
        {
          key: 'text',
          label: 'Copy plain text list',
          onSelect: () => {
            void copyExport('plain text', encodePlainTextDeck(lists, lookup));
          },
        },
      ]}
    />
  );
}
