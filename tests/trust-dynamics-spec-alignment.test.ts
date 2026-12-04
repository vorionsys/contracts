// SPDX-License-Identifier: Apache-2.0
// Copyright 2024-2026 Vorion LLC

/**
 * DEFAULT_TRUST_DYNAMICS must match the BASIS spec (@vorionsys/basis-spec,
 * canonical.ts). Contracts imports these values rather than redefining them;
 * this test fails if a hard-coded value creeps back in.
 */

import {
  calculateGain,
  calculateLoss,
  GAIN_RATE,
  PENALTY_RATIO_MAX,
  PENALTY_RATIO_MIN,
  penaltyRatio,
} from '@vorionsys/basis-spec';
import { describe, expect, it } from 'vitest';
import { DEFAULT_TRUST_DYNAMICS, RISK_MULTIPLIERS, RiskLevel } from '../src/v2/index.js';

const C = 1000;

/** Gain as documented in pre-action-gate.ts, using the contracts defaults. */
function contractsGain(score: number, r: number): number {
  return DEFAULT_TRUST_DYNAMICS.gainRate * Math.log(1 + C - score) * Math.cbrt(r);
}

/** Loss as documented in pre-action-gate.ts, using the contracts defaults. */
function contractsLoss(tier: number, r: number): number {
  const { penaltyRatioMin: min, penaltyRatioMax: max, gainRate } = DEFAULT_TRUST_DYNAMICS;
  const p = min + ((max - min) * tier) / 7;
  return -p * r * gainRate * Math.log(1 + C / 2);
}

describe('DEFAULT_TRUST_DYNAMICS matches the BASIS spec', () => {
  it('gainRate is the spec GAIN_RATE (0.05)', () => {
    expect(DEFAULT_TRUST_DYNAMICS.gainRate).toBe(GAIN_RATE);
    expect(DEFAULT_TRUST_DYNAMICS.gainRate).toBe(0.05);
  });

  it('penalty range is the spec 3x to 10x', () => {
    expect(DEFAULT_TRUST_DYNAMICS.penaltyRatioMin).toBe(PENALTY_RATIO_MIN);
    expect(DEFAULT_TRUST_DYNAMICS.penaltyRatioMax).toBe(PENALTY_RATIO_MAX);
  });

  it('linear penalty interpolation equals spec P(T) at every tier', () => {
    const { penaltyRatioMin: min, penaltyRatioMax: max } = DEFAULT_TRUST_DYNAMICS;
    for (let t = 0; t <= 7; t++) {
      expect(min + ((max - min) * t) / 7).toBeCloseTo(penaltyRatio(t), 12);
    }
  });

  it('gain with contracts defaults equals spec calculateGain for every risk level', () => {
    for (const level of Object.values(RiskLevel)) {
      const r = RISK_MULTIPLIERS[level];
      for (const score of [0, 100, 250, 550, 700, 820, 960]) {
        expect(contractsGain(score, r)).toBeCloseTo(
          calculateGain({ currentScore: score, ceiling: C, riskMultiplier: r }),
          12,
        );
      }
    }
  });

  it('loss with contracts defaults equals spec calculateLoss for every tier and risk level', () => {
    for (const level of Object.values(RiskLevel)) {
      const r = RISK_MULTIPLIERS[level];
      for (let t = 0; t <= 7; t++) {
        expect(contractsLoss(t, r)).toBeCloseTo(
          calculateLoss({ tierIndex: t, ceiling: C, riskMultiplier: r }),
          12,
        );
      }
    }
  });
});
