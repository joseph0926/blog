'use client';

import { motion } from 'motion/react';
import { useDialMode } from '../dial/use-dial';

export function SelectionMark({
  group,
  className,
}: {
  group: string;
  className: string;
}) {
  const mode = useDialMode();
  return (
    <motion.span
      aria-hidden="true"
      className={className}
      layoutId={group}
      transition={{
        duration: mode === 'reel' ? 0.22 : 0,
        ease: [0.23, 1, 0.32, 1],
      }}
    />
  );
}
