import { PageShell } from '@reader-suite/ui';
import { LibrarySearch } from '../features/library/search';

export const Dashboard = () => {
  return (
    <PageShell
      title="Voice-ready library"
      subtitle="Fetch curated NovelBin metadata and route chapters into the TTS worker without losing release cadence."
    >
      <LibrarySearch />
    </PageShell>
  );
};
