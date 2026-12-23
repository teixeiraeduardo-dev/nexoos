import { useEffect, useState, type ReactElement } from 'react';
import { GlassPanel } from '../glass/GlassPanel';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';

interface TooltipProps {
  children: ReactElement;
  content: string;
  side?: 'top' | 'right' | 'bottom' | 'left';
  shortcut?: string;
}

export function Tooltip({ children, content, side = 'top', shortcut }: TooltipProps) {
  const [portal, setPortal] = useState<HTMLElement>();
  useEffect(() => { setPortal(document.getElementById('deck-overlays') ?? undefined); }, []);

  return (
    <TooltipPrimitive.Provider delayDuration={400}>
      <TooltipPrimitive.Root>
        <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal container={portal}>
          <TooltipPrimitive.Content
            asChild
            side={side}
            sideOffset={6}
            collisionPadding={8}
          >
            <GlassPanel className="nexoos-tooltip">{content}{shortcut && <kbd className="nexoos-tooltip-shortcut">{shortcut}</kbd>}</GlassPanel>
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}
