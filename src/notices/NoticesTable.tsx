import notices from '../data/notices.json';
import { ColumnHeader } from '../ui/ColumnHeader.tsx';
import { orderedVisibleTableColumns, type TableColumn } from '../ui/tableColumns.ts';
import { useTableColumnSetup } from '../ui/useTableColumnVisibility.ts';

type NoticeDependency = {
  name: string;
  version: string;
  license: string;
  link: string;
};

const dependencies = notices.dependencies as NoticeDependency[];

const NOTICE_COLUMNS: readonly TableColumn[] = [
  { id: 'package', label: 'Package', locked: true },
  { id: 'version', label: 'Version' },
  { id: 'license', label: 'License' },
  { id: 'link', label: 'Link' },
];

const externalLinkClassName =
  'text-heading underline decoration-border underline-offset-2 hover:decoration-border-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-strong';

export function NoticesTable() {
  const {
    visibility: columnVisibility,
    order: columnOrder,
    setVisibility: setColumnVisibility,
    setOrder: setColumnOrder,
  } = useTableColumnSetup('notices-libraries', NOTICE_COLUMNS);
  const shownColumns = orderedVisibleTableColumns(NOTICE_COLUMNS, columnVisibility, columnOrder);

  return (
    <div className="min-w-0 overflow-x-auto rounded-md border border-border">
      <table
        className="min-w-full border-collapse text-left text-sm text-text"
        aria-label="Third-party licenses"
      >
        <thead className="border-b border-border bg-surface-2 text-heading">
          <tr>
            {shownColumns.map((column) => (
              <ColumnHeader
                key={column.id}
                column={column}
                columns={NOTICE_COLUMNS}
                visibility={columnVisibility}
                order={columnOrder}
                onVisibilityChange={setColumnVisibility}
                onOrderChange={setColumnOrder}
                labelClassName="font-semibold text-heading"
              />
            ))}
          </tr>
        </thead>
        <tbody>
          {dependencies.map((dep) => (
            <tr key={dep.name} className="border-b border-border last:border-b-0">
              {shownColumns.map((column) => {
                if (column.id === 'package') {
                  return (
                    <td key={column.id} className="px-3 py-2 font-medium text-heading">
                      {dep.name}
                    </td>
                  );
                }
                if (column.id === 'version') {
                  return (
                    <td key={column.id} className="px-3 py-2">
                      {dep.version}
                    </td>
                  );
                }
                if (column.id === 'license') {
                  return (
                    <td key={column.id} className="px-3 py-2">
                      {dep.license}
                    </td>
                  );
                }
                return (
                  <td key={column.id} className="px-3 py-2">
                    <a href={dep.link} className={externalLinkClassName}>
                      {dep.name}
                    </a>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
