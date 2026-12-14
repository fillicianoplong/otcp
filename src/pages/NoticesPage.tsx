import { Link } from 'react-router';

import { NoticesTable } from '../notices/NoticesTable.tsx';
import { PageContainer } from '../ui/PageContainer.tsx';
import { PageTitle } from '../ui/PageTitle.tsx';
import { SectionHeader } from '../ui/SectionHeader.tsx';

const externalLinkClassName =
  'text-heading underline decoration-border underline-offset-2 hover:decoration-border-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-strong';

const YGOPRODECK_API_GUIDE_URL = 'https://ygoprodeck.com/api-guide/';

export function NoticesPage() {
  return (
    <PageContainer className="space-y-8">
      <header className="space-y-2">
        <PageTitle>Notices</PageTitle>
        <p className="text-base text-text">
          Third-party licenses and attribution for OTCP. See also{' '}
          <Link to="/about" className={externalLinkClassName}>
            About
          </Link>
          .
        </p>
      </header>

      <section className="space-y-4" aria-labelledby="notices-libraries-heading">
        <div className="space-y-2">
          <SectionHeader id="notices-libraries-heading" size="section">
            Open-source libraries
          </SectionHeader>
          <p className="text-base text-text">
            Packages bundled with this app and their SPDX-style license identifiers.
          </p>
        </div>
        <NoticesTable />
      </section>

      <section className="space-y-2" aria-labelledby="notices-card-data-heading">
        <SectionHeader id="notices-card-data-heading" size="section">
          Card data and images
        </SectionHeader>
        <p className="text-base text-text">
          Card data, market prices, and set information come from{' '}
          <a
            href={YGOPRODECK_API_GUIDE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={externalLinkClassName}
          >
            YGOPRODeck
          </a>
          . Card images are from YGOPRODeck too; this site re-hosts them so pages load faster.
        </p>
        <p className="text-base text-text">
          Yu-Gi-Oh! card names, text, and artwork are owned by Konami. OTCP is an unofficial fan
          project and is not affiliated with or endorsed by Konami or YGOPRODeck.
        </p>
      </section>
    </PageContainer>
  );
}
