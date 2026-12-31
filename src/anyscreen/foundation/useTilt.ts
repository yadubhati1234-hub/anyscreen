import { useEffect } from 'react';
import { Platform } from 'react-native';
import {
  SensorType,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedSensor,
  useReducedMotion,
  useSharedValue,
} from 'react-native-reanimated';

import { clamp } from './math';

type Tilt = { x: SharedValue<number>; y: SharedValue<number> };

/**
 * How the phone is tilted from the way it is usually held, -1 to 1 on each axis, smoothed.
 * Feed `x` to a surface's `light` and its reflection slides as the phone moves. In a browser the
 * pointer stands in for the sensor. Stays at 0 when the person has asked for less motion.
 */
export const useTilt: () => Tilt = Platform.OS === 'web' ? usePointerTilt : useSensorTilt;

function useSensorTilt(): Tilt {
  const still = useReducedMotion();
  const { sensor } = useAnimatedSensor(SensorType.GRAVITY, { interval: 'auto' });
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const restX = useSharedValue<number | null>(null);
  const restY = useSharedValue(0);

  useAnimatedReaction(
    () => sensor.value,
    (g) => {
      if (still) return;
      if (restX.value === null) {
        restX.value = g.x;
        restY.value = g.y;
      }
      // Rest drifts towards however the phone is being held, so the light comes back to the middle.
      restX.value += (g.x - restX.value) * 0.004;
      restY.value += (g.y - restY.value) * 0.004;
      x.value += (clamp((g.x - restX.value) / 4, -1, 1) - x.value) * 0.14;
      y.value += (clamp((g.y - restY.value) / 4, -1, 1) - y.value) * 0.14;
    },
  );
  return { x, y };
}

function usePointerTilt(): Tilt {
  const still = useReducedMotion();
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  useEffect(() => {
    if (still) return;
    const move = (e: PointerEvent) => {
      x.value = clamp((e.clientX / window.innerWidth) * 2 - 1, -1, 1);
      y.value = clamp((e.clientY / window.innerHeight) * 2 - 1, -1, 1);
    };
    window.addEventListener('pointermove', move);
    return () => window.removeEventListener('pointermove', move);
  }, [still, x, y]);
  return { x, y };
}
