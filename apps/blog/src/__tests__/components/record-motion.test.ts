import { createRecordMotion } from '@/components/studio/record-motion';

test('여러 장을 건너뛰거나 방향을 바꿀 때 거쳐 온 음반의 회전을 기다리지 않는다', () => {
  const motion = createRecordMotion();
  expect(motion.update(0.4, 0, 16, 16, false)).toBe(0.4);
  expect(motion.update(4.8, 5, 32, 16, false)).toBe(4.8);
  expect(motion.update(1.6, 2, 48, 16, false)).toBe(1.6);
});

test.each([
  [1.49, 1, 1.48, 0.9],
  [1.51, 2, 1.52, 2.1],
])(
  '두 표지 사이(%s)에서 멈춘 뒤 되돌리면 지나간 표지가 튀어나오지 않는다',
  (stop, index, reverse, beyond) => {
    const motion = createRecordMotion();
    for (let now = 0; now < 600; now += 16) {
      motion.update(stop, index, now, 16, false);
    }
    expect(motion.isMoving(stop, index)).toBe(false);
    expect(motion.update(reverse, index, 600, 16, false)).toBe(index);
    expect(motion.update(beyond, index, 616, 16, false)).toBe(beyond);
  },
);

test('움직임 줄이기를 켜면 즉시 선택한 표지에 멈춘다', () => {
  const motion = createRecordMotion();
  motion.update(3.45, 3, 16, 16, false);
  expect(motion.update(3, 3, 32, 16, true)).toBe(3);
});
