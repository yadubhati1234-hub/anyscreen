import type { ReactNode } from 'react';

import { HeaderScreen } from '../../components/header';
import { Back } from './Back';

type PageBarProps = { title: string; onBack: () => void; children: ReactNode };

/** A page inside another one: the way back, its name, and what scrolls under them. */
export function PageBar({ title, onBack, children }: PageBarProps) {
  return (
    <HeaderScreen title={title} large={false} left={<Back onPress={onBack} />} scroll={SCROLL}>
      {children}
    </HeaderScreen>
  );
}

const SCROLL = { showsVerticalScrollIndicator: false, keyboardShouldPersistTaps: 'handled' } as const;
