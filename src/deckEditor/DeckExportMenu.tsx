import {
  encodeMassEntry,
  encodePlainTextDeck,
  encodeYdk,
  encodeYdke,
  type DeckExportLists,
  type ExportCardLookup,
} from '../exportCodec/index.ts';
import { copyTextToClipboard } from '../exportCodec/copyText.ts';
import { downloadTextFile } from '../exportCodec/downloadTextFile.ts';
import { Menu } from '../ui/Menu.tsx';

export function DeckExportMenu({
  lists,
  lookup,
  ydkFilename,
  onStatus,
}: {
  lists: DeckExportLists;
  lookup: ExportCardLookup;
  ydkFilename: string;
  onStatus: (message: string, tone: 'ok' | 'refuse') => void;
}) {
  const announce = (message: string) => onStatus(message, 'ok');
  const refuse = (message: string) => onStatus(message, 'refuse');

  const downloadYdk = () => {
    const text = encodeYdk(lists);
    downloadTextFile(ydkFilename, text);
    announce(`Downloaded ${ydkFilename}.`);
  };

  const copyExport = async (label: string, text: string) => {
    if (!text.trim()) {
      refuse('The deck is empty.');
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
      label="Export deck"
      trigger="Export"
      triggerClassName="inline-flex h-control items-center rounded-md border border-border bg-surface px-control-x text-sm font-medium text-heading"
      align="end"
      items={[
        {
          key: 'ydk',
          label: 'Download YDK file',
          onSelect: downloadYdk,
        },
        {
          key: 'ydke',
          label: 'Copy YDKE link',
          onSelect: () => {
            void copyExport('YDKE', encodeYdke(lists));
          },
        },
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
