'use client';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';
export const Drawer = Dialog.Root;
export const DrawerTrigger = Dialog.Trigger;
export const DrawerClose = Dialog.Close;
export function DrawerContent({ children, className, title, description }) {
  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-50 bg-black/25" />
      <Dialog.Content
        className={cn(
          'fixed inset-y-0 right-0 z-50 w-full max-w-xl overflow-y-auto border-l bg-white shadow-[-8px_0_24px_rgba(0,0,0,.08)] outline-none',
          className,
        )}
      >
        <div className="sticky top-0 z-10 flex items-start justify-between border-b bg-white px-6 py-5">
          <div>
            <Dialog.Title className="text-lg font-semibold">{title}</Dialog.Title>
            {description ? (
              <Dialog.Description className="mt-1 text-sm text-[var(--muted)]">
                {description}
              </Dialog.Description>
            ) : null}
          </div>
          <Dialog.Close
            className="rounded-md p-2 text-[#6b7280] hover:bg-[#f0f2f4]"
            aria-label="Yopish"
          >
            <X className="size-4" />
          </Dialog.Close>
        </div>
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  );
}
