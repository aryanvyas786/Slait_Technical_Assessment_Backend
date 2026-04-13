// Core invariant: veto only applies when confidence is sufficient
import { computeComposite } from './composite';
import { DimensionResult, DimensionName } from '../types';

describe('Veto Logic (The Fatal Flaw)', () => {
  const mockDimension = (
    name: DimensionName,
    score: number,
    weight: number = 20,
    confidence: number = 1
  ): DimensionResult => ({
    name,
    label: name,
    score,
    weight,
    confidence,
    details: {}
  });

  test('should not cap score if all dimensions are strong', () => {
    const dimensions = [
      mockDimension('promptSpecificity', 90),
      mockDimension('criticalEvaluation', 85),
      mockDimension('iterativeRefinement', 80)
    ];

    const result = computeComposite(dimensions);

    expect(result.score).toBeGreaterThanOrEqual(80);
    expect(result.score).toBeLessThanOrEqual(100);
    expect(result.grade).toBe('A');
  });

  test('should cap score to 69 if critical evaluation is below 35', () => {
    const dimensions = [
      mockDimension('promptSpecificity', 100),
      mockDimension('taskDecomposition', 100),
      mockDimension('criticalEvaluation', 20),
    ];

    const result = computeComposite(dimensions);

    expect(result.score).toBe(69);
    expect(result.grade).toBe('C');
  });

  test('should cap score to 69 if iterative refinement is below 35', () => {
    const dimensions = [
      mockDimension('promptSpecificity', 95),
      mockDimension('iterativeRefinement', 25),
      mockDimension('criticalEvaluation', 90),
    ];

    const result = computeComposite(dimensions);

    expect(result.score).toBe(69);
    expect(result.grade).toBe('C');
  });

  test('should not cap score if a non-critical dimension is low', () => {
    const dimensions = [
      mockDimension('promptSpecificity', 100),
      mockDimension('taskDecomposition', 10),
      mockDimension('criticalEvaluation', 100),
      mockDimension('iterativeRefinement', 100)
    ];

    const result = computeComposite(dimensions);

    expect(result.score).toBe(78);
    expect(result.grade).toBe('B');
  });

  test('should NOT apply veto if confidence is low', () => {
    const dimensions = [
      mockDimension('criticalEvaluation', 20, 20, 0.3), // low confidence
      mockDimension('promptSpecificity', 100, 60), // stronger weight → keeps avg high
    ];

    const result = computeComposite(dimensions);

    // Base score should remain high (no veto)
    expect(result.score).toBeGreaterThanOrEqual(70);
  });
});