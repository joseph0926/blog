'use client';

import { Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { HomeSearch } from '../home/home-search';

export function QuickSearch() {
  const t = useTranslations();
  const [opened, setOpened] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  function show() {
    setOpened(true);
  }
  // close 이벤트는 다음 키 입력보다 늦게 올 수 있어 닫는 시점에 상태를 맞춘다.
  function close() {
    dialog.current?.close();
    setOpened(false);
  }
  useEffect(() => {
    if (!opened) return;
    const node = dialog.current;
    if (!node) return;
    node.showModal();
    node.querySelector('input')?.focus();
  }, [opened]);
  useEffect(() => {
    const shortcut = (e: KeyboardEvent) => {
      if (
        !(e.metaKey || e.ctrlKey) ||
        e.altKey ||
        e.shiftKey ||
        e.key.toLowerCase() !== 'k'
      )
        return;
      if (!dialog.current?.parentElement?.getClientRects().length) return;
      if (document.querySelector('[role="dialog"][data-state="open"]')) return;
      e.preventDefault();
      if (dialog.current?.open) close();
      else show();
    };
    window.addEventListener('keydown', shortcut);
    return () => window.removeEventListener('keydown', shortcut);
  }, []);
  return (
    <>
      <button
        type="button"
        className="studio-find"
        aria-label={t('home.searchLabel')}
        aria-keyshortcuts="Control+k Meta+k"
        onClick={show}
      >
        <Search size={16} aria-hidden />
        <kbd aria-hidden>⌘ K</kbd>
      </button>
      <dialog
        onCancel={close}
        className="studio-dialog"
        ref={dialog}
        aria-label={t('home.searchLabel')}
        onSubmit={close}
      >
        <div>
          <strong>{t('home.searchLabel')}</strong>
          <button aria-label={t('nav.closeMenu')} onClick={close}>
            <X size={18} aria-hidden />
          </button>
        </div>
        {opened && <HomeSearch modal />}
      </dialog>
    </>
  );
}
