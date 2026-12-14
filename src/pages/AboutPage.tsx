import { Link } from 'react-router';

import { PageContainer } from '../ui/PageContainer.tsx';
import { PageTitle } from '../ui/PageTitle.tsx';
import { SectionHeader } from '../ui/SectionHeader.tsx';

const externalLinkClassName =
  'text-heading underline decoration-border underline-offset-2 hover:decoration-border-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-strong';

const YGOPRODECK_API_GUIDE_URL = 'https://ygoprodeck.com/api-guide/';

export function AboutPage() {
  return (
    <PageContainer className="space-y-8">
      <header className="space-y-2">
        <PageTitle>About</PageTitle>
        <p className="text-base text-text">
          OTCP is a Yu-Gi-Oh! card reference for searching cards, formats, decks, and collections.
        </p>
        <p className="text-base text-text">
          Open-source and third-party license details live on the{' '}
          <Link to="/notices" className={externalLinkClassName}>
            Notices
          </Link>{' '}
          page.
        </p>
      </header>

      <section className="space-y-2" aria-labelledby="about-card-data-heading">
        <SectionHeader id="about-card-data-heading" size="section">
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
