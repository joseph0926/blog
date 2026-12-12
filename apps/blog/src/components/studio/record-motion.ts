import { MathUtils } from 'three';

// position은 스크롤로 정한 위치, center는 멈춘 뒤 가운데로 맞춘 음반까지 반영한 위치다.
export function createRecordMotion() {
  let position = 0;
  let center = 0;
  let lastScroll = 0;

  return {
    isMoving(next: number, index: number) {
      return next !== position || center !== index;
    },
    update(
      next: number,
      index: number,
      now: number,
      elapsedMs: number,
      still: boolean,
    ) {
      const delta = next - position;
      position = next;
      if (still) {
        center = index;
      } else if (delta !== 0) {
        lastScroll = now;
        // 정지 후 벌어진 차이는 입력 방향으로만, 이번 이동 거리의 두 배 안에서 따라잡는다.
        center =
          delta > 0
            ? MathUtils.clamp(next, center, center + 2 * delta)
            : MathUtils.clamp(next, center + 2 * delta, center);
      } else if (now - lastScroll >= 110) {
        center = MathUtils.damp(center, index, 22, elapsedMs / 1000);
        if (Math.abs(center - index) < 0.001) center = index;
      }
      return center;
    },
  };
}
