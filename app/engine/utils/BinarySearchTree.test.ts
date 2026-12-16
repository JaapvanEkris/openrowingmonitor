/**
 * @copyright {@link https://github.com/JaapvanEkris/openrowingmonitor|OpenRowingMonitor}
 *
 * @file This tests the Binary Search Tree. As this object is fundamental for the Theil-Sen regressors, it must be tested thoroughly:
 * - Initialisation, pushes, removals of leafs and of nodes with two subtrees (on both sides), and reset
 * - Edge_01 to _08: trees without weight, invalid input, removals that find nothing, positions outside the tree, reuse after a reset and
 *   negative weights
 * - Cutoff_01: the counts above and equal or below a cutoff that equals a stored (duplicate) value
 * - Label_01 and _02: labels that hold several values (as the Theil-Sen regressors label all slopes from one point) and labels that are
 *   reused after their removal (as the StreamFilter cycles its positions)
 * - WeightedMedian_01 to _07: a dominant weight, zero weights at the boundary and at the ends, a boundary between copies of one value,
 *   the removal of the weight around the median, weights that aren't exact in binary in every push order, and a difference just above rounding
 * - Reference_01 to _04: long seeded sequences of pushes and removals, compared after every step with a sorted array: random pushes and
 *   removals, the sliding window of TSLinearSeries, the cyclic positions of StreamFilter, and weights that aren't exact in binary
 * - STRESS_Theoretical_01 to _04: the balancing under millions of updates
 *
 * Test coverage:
 *  - Statement coverage: 97.91%
 *  - Branch coverge: 95.67%
 *  - Function coverage: 100%
 *  - Line coverage: 98.7%
 */
// @vitest-environment node
import { test, assert, describe } from 'vitest'
import { createLabelledBinarySearchTree } from './BinarySearchTree.ts'
import type { BinarySearchTree } from './BinarySearchTree.ts'

describe('Initialisation of the BinarySearchTree', () => {
/**
 * Test of the response on an empty tree
 */
  test('Series behaviour with an empty tree', () => {
    const dataTree = createLabelledBinarySearchTree()
    testSize(dataTree, 0)
    testReliable(dataTree, false)
    testNumberOfValuesAbove(dataTree, 0, undefined)
    testNumberOfValuesEqualOrBelow(dataTree, 0, undefined)
    testNumberOfValuesAbove(dataTree, 10, undefined)
    testNumberOfValuesEqualOrBelow(dataTree, 10, undefined)
    testMinimum(dataTree, undefined)
    testMaximum(dataTree, undefined)
    testMedian(dataTree, undefined)
    testTotalWeight(dataTree, 0)
    testReliableWeighted(dataTree, false)
    testWeightedMedian(dataTree, undefined)
  })
})

describe('Test behaviour of the BinarySearchTree when data is pushed', () => {
/**
 * Test of the response on a tree with just pushes
 */
  test('Tree behaviour with a single pushed value. Tree = [9]', () => {
    const dataTree = createLabelledBinarySearchTree()
    dataTree.push(1, 9, 1)
    testOrderedSeries(dataTree, [9])
    testSize(dataTree, 1)
    testReliable(dataTree, true)
    testValueAtInorderPos(dataTree, 1, 9)
    testNumberOfValuesAbove(dataTree, 0, 1)
    testNumberOfValuesEqualOrBelow(dataTree, 0, 0)
    testNumberOfValuesAbove(dataTree, 10, 0)
    testNumberOfValuesEqualOrBelow(dataTree, 10, 1)
    testMinimum(dataTree, 9)
    testMaximum(dataTree, 9)
    testMedian(dataTree, 9)
    testTotalWeight(dataTree, 1)
    testReliableWeighted(dataTree, true)
    testWeightedMedian(dataTree, 9)
  })

  test('Tree behaviour with a second pushed value. Tree = [9, 3]', () => {
    const dataTree = createLabelledBinarySearchTree()
    dataTree.push(1, 9, 1)
    dataTree.push(2, 3, 1)
    testOrderedSeries(dataTree, [3, 9])
    testSize(dataTree, 2)
    testReliable(dataTree, true)
    testTotalWeight(dataTree, 2)
    testReliableWeighted(dataTree, true)
    testValueAtInorderPos(dataTree, 1, 3)
    testValueAtInorderPos(dataTree, 2, 9)
    testNumberOfValuesAbove(dataTree, 0, 2)
    testNumberOfValuesEqualOrBelow(dataTree, 0, 0)
    testNumberOfValuesAbove(dataTree, 10, 0)
    testNumberOfValuesEqualOrBelow(dataTree, 10, 2)
    testMinimum(dataTree, 3)
    testMaximum(dataTree, 9)
    testMedian(dataTree, 6)
    testWeightedMedian(dataTree, 6)
  })

  test('Tree behaviour with a third pushed value. Tree = [9, 3, 6]', () => {
    const dataTree = createLabelledBinarySearchTree()
    dataTree.push(1, 9, 1)
    dataTree.push(2, 3, 1)
    dataTree.push(3, 6, 1)
    testOrderedSeries(dataTree, [3, 6, 9])
    testSize(dataTree, 3)
    testReliable(dataTree, true)
    testValueAtInorderPos(dataTree, 1, 3)
    testValueAtInorderPos(dataTree, 2, 6)
    testValueAtInorderPos(dataTree, 3, 9)
    testNumberOfValuesAbove(dataTree, 0, 3)
    testNumberOfValuesEqualOrBelow(dataTree, 0, 0)
    testNumberOfValuesAbove(dataTree, 10, 0)
    testNumberOfValuesEqualOrBelow(dataTree, 10, 3)
    testMinimum(dataTree, 3)
    testMaximum(dataTree, 9)
    testMedian(dataTree, 6)
    testTotalWeight(dataTree, 3)
    testReliableWeighted(dataTree, true)
    testWeightedMedian(dataTree, 6)
  })

  test('Tree behaviour with three pushed value, with varying weights. Tree = [3, 6, 12]', () => {
    const dataTree = createLabelledBinarySearchTree()
    dataTree.push(1, 12, 1)
    dataTree.push(2, 3, 0)
    dataTree.push(3, 6, 1)
    testOrderedSeries(dataTree, [3, 6, 12])
    testSize(dataTree, 3)
    testReliable(dataTree, true)
    testValueAtInorderPos(dataTree, 1, 3)
    testValueAtInorderPos(dataTree, 2, 6)
    testValueAtInorderPos(dataTree, 3, 12)
    testNumberOfValuesAbove(dataTree, 0, 3)
    testNumberOfValuesEqualOrBelow(dataTree, 0, 0)
    testNumberOfValuesAbove(dataTree, 10, 1)
    testNumberOfValuesEqualOrBelow(dataTree, 10, 2)
    testMedian(dataTree, 6)
    testTotalWeight(dataTree, 2)
    testReliableWeighted(dataTree, true)
    testWeightedMedian(dataTree, 9)
  })

  test('Cutoff_01: Tree behaviour with duplicate values, counted at cutoffs that equal stored values. Tree = [3, 6, 6, 9, 12]', () => {
    const dataTree = createLabelledBinarySearchTree()
    dataTree.push(1, 6, 1)
    dataTree.push(2, 12, 1)
    dataTree.push(3, 6, 1)
    dataTree.push(4, 3, 1)
    dataTree.push(5, 9, 1)
    testOrderedSeries(dataTree, [3, 6, 6, 9, 12])
    testSize(dataTree, 5)
    testValueAtInorderPos(dataTree, 2, 6)
    testValueAtInorderPos(dataTree, 3, 6)
    testNumberOfValuesAbove(dataTree, 2.9, 5)
    testNumberOfValuesEqualOrBelow(dataTree, 2.9, 0)
    testNumberOfValuesAbove(dataTree, 3, 4)
    testNumberOfValuesEqualOrBelow(dataTree, 3, 1)
    testNumberOfValuesAbove(dataTree, 5.9, 4)
    testNumberOfValuesEqualOrBelow(dataTree, 5.9, 1)
    testNumberOfValuesAbove(dataTree, 6, 2)
    testNumberOfValuesEqualOrBelow(dataTree, 6, 3)
    testNumberOfValuesAbove(dataTree, 9, 1)
    testNumberOfValuesEqualOrBelow(dataTree, 9, 4)
    testNumberOfValuesAbove(dataTree, 12, 0)
    testNumberOfValuesEqualOrBelow(dataTree, 12, 5)
    testMinimum(dataTree, 3)
    testMaximum(dataTree, 12)
    testMedian(dataTree, 6)
    testWeightedMedian(dataTree, 6)
  })
})

describe('Test behaviour of the BinarySearchTree when data is pushed and simple (leaf) removals', () => {
/**
 * Test of the response on a tree with inserts and removals
 */
  test('Tree behaviour with a fourth pushed value, with varying weights. Tree = [3, 6, 12]', () => {
    const dataTree = createLabelledBinarySearchTree()
    dataTree.push(1, 9, 0.5)
    dataTree.push(2, 3, 0)
    dataTree.push(3, 6, 1)
    testSize(dataTree, 3)
    testReliable(dataTree, true)
    testTotalWeight(dataTree, 1.5)
    dataTree.remove(1)
    testSize(dataTree, 2)
    testReliable(dataTree, true)
    testTotalWeight(dataTree, 1)
    testReliableWeighted(dataTree, true)
    dataTree.push(4, 12, 1)
    testOrderedSeries(dataTree, [3, 6, 12])
    testSize(dataTree, 3)
    testReliable(dataTree, true)
    testTotalWeight(dataTree, 2)
    testValueAtInorderPos(dataTree, 1, 3)
    testValueAtInorderPos(dataTree, 2, 6)
    testValueAtInorderPos(dataTree, 3, 12)
    testNumberOfValuesAbove(dataTree, 0, 3)
    testNumberOfValuesEqualOrBelow(dataTree, 0, 0)
    testNumberOfValuesAbove(dataTree, 10, 1)
    testNumberOfValuesEqualOrBelow(dataTree, 10, 2)
    testMedian(dataTree, 6)
    testWeightedMedian(dataTree, 9)
  })

  test('Tree behaviour with a fifth pushed value. Series = [6, 12, -3]', () => {
    const dataTree = createLabelledBinarySearchTree()
    dataTree.push(1, 9, 0)
    dataTree.push(2, 3, 0)
    dataTree.push(3, 6, 0)
    testOrderedSeries(dataTree, [3, 6, 9])
    testSize(dataTree, 3)
    testReliable(dataTree, true)
    testValueAtInorderPos(dataTree, 1, 3)
    testValueAtInorderPos(dataTree, 2, 6)
    testValueAtInorderPos(dataTree, 3, 9)
    testNumberOfValuesAbove(dataTree, 0, 3)
    testNumberOfValuesEqualOrBelow(dataTree, 0, 0)
    testNumberOfValuesAbove(dataTree, 10, 0)
    testNumberOfValuesEqualOrBelow(dataTree, 10, 3)
    testMedian(dataTree, 6)
    testTotalWeight(dataTree, 0)
    testReliableWeighted(dataTree, false)
    testWeightedMedian(dataTree, undefined)
    dataTree.remove(1)
    testOrderedSeries(dataTree, [3, 6])
    dataTree.push(4, 12, 1)
    testOrderedSeries(dataTree, [3, 6, 12])
    dataTree.remove(2)
    testOrderedSeries(dataTree, [6, 12])
    dataTree.push(5, -3, 0)
    testOrderedSeries(dataTree, [-3, 6, 12])
    testSize(dataTree, 3)
    testReliable(dataTree, true)
    testValueAtInorderPos(dataTree, 1, -3)
    testValueAtInorderPos(dataTree, 2, 6)
    testValueAtInorderPos(dataTree, 3, 12)
    testNumberOfValuesAbove(dataTree, 0, 2)
    testNumberOfValuesEqualOrBelow(dataTree, 0, 1)
    testNumberOfValuesAbove(dataTree, 10, 1)
    testNumberOfValuesEqualOrBelow(dataTree, 10, 2)
    testMedian(dataTree, 6)
    testTotalWeight(dataTree, 1)
    testReliableWeighted(dataTree, true)
    testWeightedMedian(dataTree, 12)
  })
})

describe('Test behaviour of the BinarySearchTree when data is pushed and complex (node) removals', () => {
/**
 * Test of the response during complex removals (with subtrees being moved around)
 */
  test('Tree behaviour with complex removals. Series = [9, 6, 5, 8, 7, 9, 12, 10, 11]', () => {
    const dataTree = createLabelledBinarySearchTree()
    dataTree.push(1, 9, 0.5)
    dataTree.push(2, 6, 0.5)
    dataTree.push(3, 5, 1)
    dataTree.push(4, 8, 0.5)
    dataTree.push(5, 7, 1)
    dataTree.push(6, 9, 1)
    dataTree.push(7, 12, 1)
    dataTree.push(8, 10, 1)
    dataTree.push(9, 11, 1)
    testOrderedSeries(dataTree, [5, 6, 7, 8, 9, 9, 10, 11, 12])
    testSize(dataTree, 9)
    testReliable(dataTree, true)
    testTotalWeight(dataTree, 7.5)
    testReliableWeighted(dataTree, true)
    testValueAtInorderPos(dataTree, 5, 9)
    testMinimum(dataTree, 5)
    testMaximum(dataTree, 12)
    testMedian(dataTree, 9)
    testWeightedMedian(dataTree, 9)
    dataTree.remove(1)
    testOrderedSeries(dataTree, [5, 6, 7, 8, 9, 10, 11, 12])
    testSize(dataTree, 8)
    testReliable(dataTree, true)
    testTotalWeight(dataTree, 7)
    testReliableWeighted(dataTree, true)
    testValueAtInorderPos(dataTree, 4, 8)
    testValueAtInorderPos(dataTree, 5, 9)
    testMedian(dataTree, 8.5)
    testWeightedMedian(dataTree, 9)
    dataTree.remove(3)
    testOrderedSeries(dataTree, [6, 7, 8, 9, 10, 11, 12])
    testSize(dataTree, 7)
    testReliable(dataTree, true)
    testTotalWeight(dataTree, 6)
    testValueAtInorderPos(dataTree, 4, 9)
    testMedian(dataTree, 9)
    testWeightedMedian(dataTree, 9.5)
  })

  // Test based on https://levelup.gitconnected.com/deletion-in-binary-search-tree-with-javascript-fded82e1791c
  test('Tree behaviour with complex removals. Series = [50, 30, 70, 20, 40, 60, 80]', () => {
    const dataTree = createLabelledBinarySearchTree()
    dataTree.push(1, 50, 1)
    dataTree.push(2, 30, 1)
    dataTree.push(3, 70, 0.5)
    dataTree.push(4, 20, 1)
    dataTree.push(5, 40, 1)
    dataTree.push(6, 60, 1)
    dataTree.push(7, 80, 0.5)
    testOrderedSeries(dataTree, [20, 30, 40, 50, 60, 70, 80])
    testSize(dataTree, 7)
    testReliable(dataTree, true)
    testTotalWeight(dataTree, 6)
    testReliableWeighted(dataTree, true)
    testValueAtInorderPos(dataTree, 4, 50)
    dataTree.remove(4)
    testOrderedSeries(dataTree, [30, 40, 50, 60, 70, 80])
    testSize(dataTree, 6)
    testReliable(dataTree, true)
    testValueAtInorderPos(dataTree, 3, 50)
    testValueAtInorderPos(dataTree, 4, 60)
    testMedian(dataTree, 55)
    testTotalWeight(dataTree, 5)
    testReliableWeighted(dataTree, true)
    testWeightedMedian(dataTree, 50)
    dataTree.remove(2)
    testOrderedSeries(dataTree, [40, 50, 60, 70, 80])
    testSize(dataTree, 5)
    testReliable(dataTree, true)
    testValueAtInorderPos(dataTree, 3, 60)
    testMedian(dataTree, 60)
    testReliableWeighted(dataTree, true)
    testWeightedMedian(dataTree, 55)
    dataTree.remove(1)
    testOrderedSeries(dataTree, [40, 60, 70, 80])
    testSize(dataTree, 4)
    testTotalWeight(dataTree, 3)
    testValueAtInorderPos(dataTree, 2, 60)
    testValueAtInorderPos(dataTree, 3, 70)
    testMedian(dataTree, 65)
    testReliableWeighted(dataTree, true)
    testWeightedMedian(dataTree, 60)
  })

  // The pushes build the tree 50(30(20 40(35 -)) 70(- 80)): the root's left subtree is the larger, so its removal moves up the closest
  // predecessor 40, which is reached by a step to the right and has a left child of its own
  test('Tree behaviour with the removal of a node whose left subtree is the larger. Series = [50, 30, 70, 20, 40, 35, 80]', () => {
    const dataTree = createLabelledBinarySearchTree()
    dataTree.push(1, 50, 1)
    dataTree.push(2, 30, 0.5)
    dataTree.push(3, 70, 3)
    dataTree.push(4, 20, 1)
    dataTree.push(5, 40, 2)
    dataTree.push(6, 35, 0.5)
    dataTree.push(7, 80, 1)
    testOrderedSeries(dataTree, [20, 30, 35, 40, 50, 70, 80])
    testSize(dataTree, 7)
    testTotalWeight(dataTree, 9)
    testMedian(dataTree, 40)
    testWeightedMedian(dataTree, 50)
    dataTree.remove(1)
    testOrderedSeries(dataTree, [20, 30, 35, 40, 70, 80])
    testSize(dataTree, 6)
    testReliable(dataTree, true)
    testTotalWeight(dataTree, 8)
    testReliableWeighted(dataTree, true)
    testValueAtInorderPos(dataTree, 1, 20)
    testValueAtInorderPos(dataTree, 2, 30)
    testValueAtInorderPos(dataTree, 3, 35)
    testValueAtInorderPos(dataTree, 4, 40)
    testValueAtInorderPos(dataTree, 5, 70)
    testValueAtInorderPos(dataTree, 6, 80)
    testNumberOfValuesAbove(dataTree, 35, 3)
    testNumberOfValuesEqualOrBelow(dataTree, 35, 3)
    testMinimum(dataTree, 20)
    testMaximum(dataTree, 80)
    testMedian(dataTree, 37.5)
    testWeightedMedian(dataTree, 55)
    dataTree.remove(2)
    testOrderedSeries(dataTree, [20, 35, 40, 70, 80])
    testSize(dataTree, 5)
    testTotalWeight(dataTree, 7.5)
    testValueAtInorderPos(dataTree, 2, 35)
    testValueAtInorderPos(dataTree, 3, 40)
    testMedian(dataTree, 40)
    testWeightedMedian(dataTree, 70)
  })
})

describe('Test behaviour of the BinarySearchTree with labels', () => {
  test('Label_01: Tree behaviour with the removal of a label that holds several values. Series = [5, 6, 7, 8, 4]', () => {
    const dataTree = createLabelledBinarySearchTree()
    dataTree.push(1, 5, 1)
    dataTree.push(2, 6, 1)
    dataTree.push(1, 7, 2)
    dataTree.push(3, 8, 1)
    dataTree.push(1, 4, 0.5)
    testOrderedSeries(dataTree, [4, 5, 6, 7, 8])
    testSize(dataTree, 5)
    testTotalWeight(dataTree, 5.5)
    testMedian(dataTree, 6)
    testWeightedMedian(dataTree, 7)
    dataTree.remove(1)
    testOrderedSeries(dataTree, [6, 8])
    testSize(dataTree, 2)
    testTotalWeight(dataTree, 2)
    testMinimum(dataTree, 6)
    testMaximum(dataTree, 8)
    testMedian(dataTree, 7)
    testWeightedMedian(dataTree, 7)
  })

  test('Label_02: Tree behaviour with a label that is reused after its removal. Series = [5, 9, 7]', () => {
    const dataTree = createLabelledBinarySearchTree()
    dataTree.push(1, 5, 1)
    dataTree.push(2, 9, 1)
    dataTree.remove(1)
    dataTree.push(1, 7, 1)
    testOrderedSeries(dataTree, [7, 9])
    testSize(dataTree, 2)
    testTotalWeight(dataTree, 2)
    dataTree.remove(2)
    testOrderedSeries(dataTree, [7])
    testMedian(dataTree, 7)
    dataTree.remove(1)
    testOrderedSeries(dataTree, [])
    testSize(dataTree, 0)
    testReliable(dataTree, false)
  })
})

describe('Test behaviour of the BinarySearchTree in edge cases', () => {
  test('Edge_01: Tree behaviour with three pushed values, with NO weights. Tree = [3, 6, 12]', () => {
    const dataTree = createLabelledBinarySearchTree()
    dataTree.push(1, 12, 0)
    dataTree.push(2, 3, 0)
    dataTree.push(3, 6, 0)
    testOrderedSeries(dataTree, [3, 6, 12])
    testSize(dataTree, 3)
    testReliable(dataTree, true)
    testValueAtInorderPos(dataTree, 1, 3)
    testValueAtInorderPos(dataTree, 2, 6)
    testValueAtInorderPos(dataTree, 3, 12)
    testNumberOfValuesAbove(dataTree, 0, 3)
    testNumberOfValuesEqualOrBelow(dataTree, 0, 0)
    testNumberOfValuesAbove(dataTree, 10, 1)
    testNumberOfValuesEqualOrBelow(dataTree, 10, 2)
    testMedian(dataTree, 6)
    testTotalWeight(dataTree, 0)
    testReliableWeighted(dataTree, false)
    testWeightedMedian(dataTree, undefined)
  })

  test('Edge_02: Tree behaviour with a four pushed values and a removal, resulting in a weightless tree. Series = [3, 6, 9]', () => {
    const dataTree = createLabelledBinarySearchTree()
    dataTree.push(1, 9, 1)
    dataTree.push(2, 9, 0)
    dataTree.push(3, 3, 0)
    dataTree.push(4, 6, 0)
    testOrderedSeries(dataTree, [3, 6, 9, 9])
    testSize(dataTree, 4)
    testReliable(dataTree, true)
    testMedian(dataTree, 7.5)
    testTotalWeight(dataTree, 1)
    testReliableWeighted(dataTree, true)
    testWeightedMedian(dataTree, 9)
    dataTree.remove(1)
    testOrderedSeries(dataTree, [3, 6, 9])
    testSize(dataTree, 3)
    testReliable(dataTree, true)
    testMedian(dataTree, 6)
    testTotalWeight(dataTree, 0)
    testReliableWeighted(dataTree, false)
    testWeightedMedian(dataTree, undefined)
  })

  test('Edge_03: Tree behaviour with a four pushed values and a removal of all points, resulting in an empty tree. Series = []', () => {
    const dataTree = createLabelledBinarySearchTree()
    dataTree.push(1, 9, 1)
    dataTree.push(2, 9, 0)
    dataTree.push(3, 3, 0)
    dataTree.push(4, 6, 0)
    testOrderedSeries(dataTree, [3, 6, 9, 9])
    testSize(dataTree, 4)
    testReliable(dataTree, true)
    testMedian(dataTree, 7.5)
    testTotalWeight(dataTree, 1)
    testReliableWeighted(dataTree, true)
    testWeightedMedian(dataTree, 9)
    dataTree.remove(1)
    dataTree.remove(2)
    dataTree.remove(3)
    dataTree.remove(4)
    testSize(dataTree, 0)
    testReliable(dataTree, false)
    testNumberOfValuesAbove(dataTree, 0, undefined)
    testNumberOfValuesEqualOrBelow(dataTree, 0, undefined)
    testNumberOfValuesAbove(dataTree, 10, undefined)
    testNumberOfValuesEqualOrBelow(dataTree, 10, undefined)
    testMinimum(dataTree, undefined)
    testMaximum(dataTree, undefined)
    testMedian(dataTree, undefined)
    testTotalWeight(dataTree, 0)
    testReliableWeighted(dataTree, false)
    testWeightedMedian(dataTree, undefined)
  })

  test('Edge_04: Tree behaviour with invalid values and weights, and a value without a weight. Series = [5, 7]', () => {
    const dataTree = createLabelledBinarySearchTree()
    dataTree.push(1, NaN, 1)
    dataTree.push(2, undefined as unknown as number, 1)
    testSize(dataTree, 0)
    testReliable(dataTree, false)
    dataTree.push(3, 5, NaN)
    testOrderedSeries(dataTree, [5])
    testTotalWeight(dataTree, 0.01)
    testReliableWeighted(dataTree, true)
    testWeightedMedian(dataTree, 5)
    dataTree.push(4, 7)
    testOrderedSeries(dataTree, [5, 7])
    testSize(dataTree, 2)
    testTotalWeight(dataTree, 1.01)
    testMedian(dataTree, 6)
    testWeightedMedian(dataTree, 7)
  })

  test('Edge_05: Tree behaviour with removals that find nothing to remove. Series = [9, 3, 6]', () => {
    const dataTree = createLabelledBinarySearchTree()
    dataTree.remove(1)
    testSize(dataTree, 0)
    testReliable(dataTree, false)
    testOrderedSeries(dataTree, [])
    dataTree.push(1, 9, 1)
    dataTree.push(2, 3, 1)
    dataTree.push(3, 6, 1)
    dataTree.remove(4)
    testOrderedSeries(dataTree, [3, 6, 9])
    testSize(dataTree, 3)
    testTotalWeight(dataTree, 3)
    dataTree.remove(2)
    dataTree.remove(2)
    testOrderedSeries(dataTree, [6, 9])
    testSize(dataTree, 2)
    testTotalWeight(dataTree, 2)
    testMedian(dataTree, 7.5)
  })

  // The pushes of 9 and 3 build the tree 9(3 -), and adding 12 builds 9(3 12): positions beyond the last value end in a missing right
  // subtree of a node with and of a node without a left subtree
  test('Edge_06: Tree behaviour with positions outside the tree. Series = [9, 3, 12]', () => {
    const dataTree = createLabelledBinarySearchTree()
    testValueAtInorderPos(dataTree, 1, undefined)
    dataTree.push(1, 9, 1)
    dataTree.push(2, 3, 1)
    testValueAtInorderPos(dataTree, 0, undefined)
    testValueAtInorderPos(dataTree, 3, undefined)
    dataTree.push(3, 12, 1)
    testValueAtInorderPos(dataTree, 3, 12)
    testValueAtInorderPos(dataTree, 4, undefined)
  })

  test('Edge_08: Tree behaviour with negative weights, which count as 0.01. Series = [4, 6]', () => {
    const dataTree = createLabelledBinarySearchTree()
    dataTree.push(1, 4, -1)
    dataTree.push(2, 6, -0.5)
    testOrderedSeries(dataTree, [4, 6])
    testTotalWeight(dataTree, 0.02)
    testReliableWeighted(dataTree, true)
    testWeightedMedian(dataTree, 5)
    dataTree.push(3, 8, 1)
    testTotalWeight(dataTree, 1.02)
    testWeightedMedian(dataTree, 8)
  })
})

describe('Test of the weighted median of the BinarySearchTree', () => {
  test('WeightedMedian_01: Tree behaviour with a value that holds more than half of the weight. Series = [1, 2, 3]', () => {
    const dataTree = createLabelledBinarySearchTree()
    dataTree.push(1, 1, 1)
    dataTree.push(2, 2, 1)
    dataTree.push(3, 3, 5)
    testTotalWeight(dataTree, 7)
    testMedian(dataTree, 2)
    testWeightedMedian(dataTree, 3)
  })

  test('WeightedMedian_02: Tree behaviour with half of the weight ending at a value that is followed by a value without weight. Series = [1, 2.5, 3]', () => {
    const dataTree = createLabelledBinarySearchTree()
    dataTree.push(1, 1, 1)
    dataTree.push(2, 2.5, 0)
    dataTree.push(3, 3, 1)
    testTotalWeight(dataTree, 2)
    testMedian(dataTree, 2.5)
    testWeightedMedian(dataTree, 2)
  })

  test('WeightedMedian_03: Tree behaviour with values without weight at both ends. Series = [0, 4, 8, 100]', () => {
    const dataTree = createLabelledBinarySearchTree()
    dataTree.push(1, 0, 0)
    dataTree.push(2, 4, 1)
    dataTree.push(3, 8, 3)
    dataTree.push(4, 100, 0)
    testTotalWeight(dataTree, 4)
    testMedian(dataTree, 6)
    testWeightedMedian(dataTree, 8)
  })

  test('WeightedMedian_04: Tree behaviour with half of the weight ending between two copies of the same value. Series = [5, 7, 7, 9]', () => {
    const dataTree = createLabelledBinarySearchTree()
    dataTree.push(1, 9, 2)
    dataTree.push(2, 7, 1)
    dataTree.push(3, 5, 2)
    dataTree.push(4, 7, 1)
    testTotalWeight(dataTree, 6)
    testMedian(dataTree, 7)
    testWeightedMedian(dataTree, 7)
  })

  test('WeightedMedian_05: Tree behaviour with the removal of the weight around the weighted median. Series = [1, 2, 3, 4]', () => {
    const dataTree = createLabelledBinarySearchTree()
    dataTree.push(1, 1, 1)
    dataTree.push(2, 2, 1)
    dataTree.push(3, 3, 3)
    dataTree.push(4, 4, 1)
    testMedian(dataTree, 2.5)
    testWeightedMedian(dataTree, 3)
    dataTree.remove(3)
    testOrderedSeries(dataTree, [1, 2, 4])
    testTotalWeight(dataTree, 3)
    testMedian(dataTree, 2)
    testWeightedMedian(dataTree, 2)
  })

  // Half of the total weight of 0.6 ends exactly at value 2. In binary, 0.1 + 0.2 is just above 0.3 and the total depends on the order of
  // the sums (0.6 or 0.6000000000000001), so without a rounding tolerance the push order decides between 2.5 and 2
  test('WeightedMedian_06: Tree behaviour with weights that aren\'t exact in binary, pushed in all six orders. Series = [1, 2, 3]', () => {
    const firstTree = createLabelledBinarySearchTree()
    firstTree.push(1, 1, 0.1)
    firstTree.push(2, 2, 0.2)
    firstTree.push(3, 3, 0.3)
    testWeightedMedian(firstTree, 2.5)
    const secondTree = createLabelledBinarySearchTree()
    secondTree.push(1, 1, 0.1)
    secondTree.push(3, 3, 0.3)
    secondTree.push(2, 2, 0.2)
    testWeightedMedian(secondTree, 2.5)
    const thirdTree = createLabelledBinarySearchTree()
    thirdTree.push(2, 2, 0.2)
    thirdTree.push(1, 1, 0.1)
    thirdTree.push(3, 3, 0.3)
    testWeightedMedian(thirdTree, 2.5)
    const fourthTree = createLabelledBinarySearchTree()
    fourthTree.push(2, 2, 0.2)
    fourthTree.push(3, 3, 0.3)
    fourthTree.push(1, 1, 0.1)
    testWeightedMedian(fourthTree, 2.5)
    const fifthTree = createLabelledBinarySearchTree()
    fifthTree.push(3, 3, 0.3)
    fifthTree.push(1, 1, 0.1)
    fifthTree.push(2, 2, 0.2)
    testWeightedMedian(fifthTree, 2.5)
    const sixthTree = createLabelledBinarySearchTree()
    sixthTree.push(3, 3, 0.3)
    sixthTree.push(2, 2, 0.2)
    sixthTree.push(1, 1, 0.1)
    testWeightedMedian(sixthTree, 2.5)
  })

  // The second weight exceeds the first by 2e-12, far more than the rounding of a sum of two weights (about 1e-15 here), so half of the
  // total weight lies past the first value: the rounding tolerance must not turn a real difference into a tie
  test('WeightedMedian_07: Tree behaviour with half of the weight just past a value, by far more than rounding. Series = [1, 2]', () => {
    const dataTree = createLabelledBinarySearchTree()
    dataTree.push(1, 1, 1)
    dataTree.push(2, 2, 1.000000000002)
    testMedian(dataTree, 1.5)
    testWeightedMedian(dataTree, 2)
  })
})

/**
 * These compare the tree after every step with a sorted array of the same values. The sequences are seeded, so a failure reproduces. In
 * Reference_01 to _03 all weights are multiples of 0.25, which add up exactly in any order, so every result can be compared exactly (see
 * testAgainstReference). Reference_04 uses weights that aren't exact in binary, so it only compares the weighted median
 */
describe('Test behaviour of the BinarySearchTree against a sorted reference', () => {
  test('Reference_01: 2000 random pushes and removals, with many duplicate values and labels that hold several values', () => {
    const dataTree = createLabelledBinarySearchTree()
    const reference: ReferenceEntry[] = []
    const random = createSeededRandom(20261213)
    const weights = [0, 0.5, 1, 1.5, 2]
    let step = 0
    while (step < 2000) {
      if (random.next() < 0.3) {
        const label = Math.floor(random.next() * 40)
        dataTree.remove(label)
        removeFromReference(reference, label)
      } else {
        const label = Math.floor(random.next() * 40)
        const value = Math.floor(random.next() * 20) - 5
        const weight = weights[Math.floor(random.next() * weights.length)]
        dataTree.push(label, value, weight)
        insertIntoReference(reference, label, value, weight)
      }
      testAgainstReference(dataTree, reference, step)
      step++
    }
  }, 60000) // Timeout value in ms

  test('Reference_02: A sliding window of 10 points, as TSLinearSeries labels its slopes with the x of the point they start at', () => {
    const dataTree = createLabelledBinarySearchTree()
    const reference: ReferenceEntry[] = []
    const random = createSeededRandom(7)
    const pointWeights = [0.5, 1, 2]
    const windowLength = 10
    const windowX: number[] = []
    const windowY: number[] = []
    const windowWeight: number[] = []
    let x = 0
    while (x < 400) {
      if (windowX.length >= windowLength) {
        dataTree.remove(windowX[0])
        removeFromReference(reference, windowX[0])
        windowX.shift()
        windowY.shift()
        windowWeight.shift()
      }
      const y = 0.001 * x + Math.floor(random.next() * 64) / 4096
      const weight = pointWeights[Math.floor(random.next() * pointWeights.length)]
      let earlierPoint = 0
      while (earlierPoint < windowX.length) {
        const slope = (y - windowY[earlierPoint]) / (x - windowX[earlierPoint])
        dataTree.push(windowX[earlierPoint], slope, windowWeight[earlierPoint] * weight)
        insertIntoReference(reference, windowX[earlierPoint], slope, windowWeight[earlierPoint] * weight)
        earlierPoint++
      }
      windowX.push(x)
      windowY.push(y)
      windowWeight.push(weight)
      testAgainstReference(dataTree, reference, x)
      x++
    }
  }, 60000) // Timeout value in ms

  test('Reference_03: 3000 values in 7 cyclic positions, as StreamFilter removes and pushes them, on a rising trend', () => {
    const dataTree = createLabelledBinarySearchTree()
    const reference: ReferenceEntry[] = []
    const random = createSeededRandom(31)
    const maximumLength = 7
    let position = 0
    let step = 0
    while (step < 3000) {
      position = (position + 1) % maximumLength
      dataTree.remove(position)
      removeFromReference(reference, position)
      const value = step + Math.floor(random.next() * 16)
      dataTree.push(position, value, 1)
      insertIntoReference(reference, position, value, 1)
      testAgainstReference(dataTree, reference, step)
      step++
    }
  }, 60000) // Timeout value in ms

  // The reference holds each weight as a whole number of steps of 1.1, so its sums are exact and it finds every value that ends at exactly
  // half of the total weight. The tree's sums of the same weights round differently, depending on the order of the pushes. At these weights
  // the rounding exceeds the number of values times Number.EPSILON, so the tree's tolerance also has to grow with the total weight
  test('Reference_04: 3000 random pushes and removals with weights in steps of 1.1, compared on the weighted median', () => {
    const dataTree = createLabelledBinarySearchTree()
    const reference: ReferenceEntry[] = []
    const random = createSeededRandom(5)
    const weightSteps = [0, 1, 2, 3, 4, 6]
    let step = 0
    while (step < 3000) {
      if (random.next() < 0.3) {
        const label = Math.floor(random.next() * 40)
        dataTree.remove(label)
        removeFromReference(reference, label)
      } else {
        const label = Math.floor(random.next() * 40)
        const value = Math.floor(random.next() * 100)
        const numberOfWeightSteps = weightSteps[Math.floor(random.next() * weightSteps.length)]
        dataTree.push(label, value, numberOfWeightSteps * 1.1)
        insertIntoReference(reference, label, value, numberOfWeightSteps)
      }
      const expectedValue = referenceWeightedMedian(reference)
      assert.strictEqual(dataTree.weightedMedian(), expectedValue, `Step ${step}: weighted median should be ${expectedValue}, encountered ${dataTree.weightedMedian()}`)
      step++
    }
  }, 60000) // Timeout value in ms
})

describe('Test behaviour of the BinarySearchTree in heavy update scenarios', () => {
// These stress tests test the reliability of the binary search tree storage and balancing properties after a huge number of updates
  test('STRESS_Theoretical_01: Stress test of the BinarySearchTree with 6,400,000 random inserts', () => {
    const dataTree = createLabelledBinarySearchTree()

    dataTree.push(0.50, 0.50, 1)
    dataTree.push(0.25, 0.25, 1)
    dataTree.push(0.125, 0.125, 1)
    dataTree.push(0.375, 0.375, 1)
    dataTree.push(0.75, 0.75, 1)
    dataTree.push(0.625, 0.625, 1)
    dataTree.push(0.875, 0.875, 1)

    let j = 0
    let randomvalue
    while (j < 3200000) {
      randomvalue = Math.random()
      dataTree.push(randomvalue, randomvalue, 1)
      dataTree.push(randomvalue, 1 - randomvalue, 1)
      j++
    }
    testSize(dataTree, 6400007)
    testTotalWeight(dataTree, 6400007)
  }, 120000) // Timeout value in ms

  test('STRESS_Theoretical_02: Stress test of the BinarySearchTree with 6,400,000 identical inserts (balancing test)', () => {
    const dataTree = createLabelledBinarySearchTree()

    let j = 0
    while (j < 6400000) {
      dataTree.push(j, 1, 1)
      j++
    }
    testSize(dataTree, 6400000)
    testTotalWeight(dataTree, 6400000)
    testMinimum(dataTree, 1)
    testMaximum(dataTree, 1)
    testMedian(dataTree, 1)
  }, 90000) // Timeout value in ms

  test('STRESS_Theoretical_03: Stress test of the BinarySearchTree with 6,400,000 reverse ordered datapoints (balancing test)', () => {
    const dataTree = createLabelledBinarySearchTree()

    let j = 0
    while (j < 6400000) {
      dataTree.push(j, 6400000 - j, 1)
      j++
    }
    dataTree.push(6400000, 0, 1)
    testSize(dataTree, 6400001)
    testTotalWeight(dataTree, 6400001)
    testMinimum(dataTree, 0)
    testMaximum(dataTree, 6400000)
    testMedian(dataTree, 3200000)
  }, 90000) // Timeout value in ms

  test('STRESS_Theoretical_04: Stress test of the BinarySearchTree with 64,000 reverse ordered datapoints, with removals and readditon of 32,000 (balancing test)', () => {
    const dataTree = createLabelledBinarySearchTree()

    // Let's create the initial tree
    let j = 0
    while (j < 64000) {
      dataTree.push(j, 64000 - j, 1)
      j++
    }
    dataTree.push(64000, 0, 1)
    testSize(dataTree, 64001)
    testTotalWeight(dataTree, 64001)
    testMinimum(dataTree, 0)
    testMaximum(dataTree, 64000)
    testMedian(dataTree, 32000)

    // Let's remove the first 32000 datapoints (cutting of the head of the tree)
    j = 0
    while (j < 32000) {
      dataTree.remove(j)
      j++
    }

    // Let's insert the datapoints again
    j = 0
    while (j < 32000) {
      dataTree.push(j, 64000 - j, 1)
      j++
    }
    testSize(dataTree, 64001)
    testTotalWeight(dataTree, 64001)
    testMinimum(dataTree, 0)
    testMaximum(dataTree, 64000)
    testMedian(dataTree, 32000)
  }, 300000) // Timeout value in ms
})

describe('Reset behaviour of the BinarySearchTree', () => {
/**
 * Test of the response on an empty tree
 */
  test('Tree behaviour with a five pushed values followed by a reset, Tree = []', () => {
    const dataTree = createLabelledBinarySearchTree()
    dataTree.push(1, 9)
    dataTree.push(2, 3)
    dataTree.push(3, 6)
    dataTree.push(4, 12)
    dataTree.push(5, -3)
    testOrderedSeries(dataTree, [-3, 3, 6, 9, 12])
    dataTree.reset()
    testSize(dataTree, 0)
    testTotalWeight(dataTree, 0)
    testNumberOfValuesAbove(dataTree, 0, undefined)
    testNumberOfValuesEqualOrBelow(dataTree, 0, undefined)
    testNumberOfValuesAbove(dataTree, 10, undefined)
    testNumberOfValuesEqualOrBelow(dataTree, 10, undefined)
    testMinimum(dataTree, undefined)
    testMaximum(dataTree, undefined)
    testMedian(dataTree, undefined)
    testWeightedMedian(dataTree, undefined)
  })

  test('Edge_07: Tree behaviour when it is reset twice and then used again. Tree = [1, 12]', () => {
    const dataTree = createLabelledBinarySearchTree()
    dataTree.push(1, 9)
    dataTree.push(2, 3)
    dataTree.reset()
    dataTree.reset()
    testSize(dataTree, 0)
    dataTree.push(3, 12, 2)
    dataTree.push(4, 1, 1)
    dataTree.remove(1)
    testOrderedSeries(dataTree, [1, 12])
    testSize(dataTree, 2)
    testReliable(dataTree, true)
    testTotalWeight(dataTree, 3)
    testMinimum(dataTree, 1)
    testMaximum(dataTree, 12)
    testMedian(dataTree, 6.5)
    testWeightedMedian(dataTree, 12)
  })
})

interface ReferenceEntry {
  readonly label: number
  readonly value: number
  readonly weight: number
}

/**
 * @description A deterministic sequence of numbers in [0, 1) (Mulberry32), so a failing reference test can be reproduced
 */
function createSeededRandom (seed: number) {
  let state = seed >>> 0

  function next (): number {
    state = (state + 0x6D2B79F5) >>> 0
    let mixed = state
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1)
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61)
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }

  return { next }
}

/**
 * @description Inserts an entry behind all entries with an equal or lower value, so the reference stays sorted by value
 */
function insertIntoReference (reference: ReferenceEntry[], label: number, value: number, weight: number): void {
  let position = 0
  while (position < reference.length && reference[position].value <= value) {
    position++
  }
  reference.splice(position, 0, { label, value, weight })
}

function removeFromReference (reference: ReferenceEntry[], label: number): void {
  let position = 0
  while (position < reference.length) {
    if (reference[position].label === label) {
      reference.splice(position, 1)
    } else {
      position++
    }
  }
}

function referenceTotalWeight (reference: Readonly<ReferenceEntry[]>): number {
  let totalWeight = 0
  let position = 0
  while (position < reference.length) {
    totalWeight += reference[position].weight
    position++
  }
  return totalWeight
}

function referenceMedian (reference: Readonly<ReferenceEntry[]>): number | undefined {
  if (reference.length === 0) { return undefined }
  const middle = Math.floor(reference.length / 2)
  if (reference.length % 2 !== 0) { return reference[middle].value }
  return (reference[middle - 1].value + reference[middle].value) / 2
}

/**
 * @description The weighted median as the tree defines it: the first value at which the cumulative weight reaches half of the total weight.
 * When it reaches exactly half, the weighted median is the average of that value and the next value with weight
 */
function referenceWeightedMedian (reference: Readonly<ReferenceEntry[]>): number | undefined {
  const totalWeight = referenceTotalWeight(reference)
  if (!(totalWeight > 0)) { return undefined }
  let cumulativeWeight = 0
  let position = 0
  while (cumulativeWeight + reference[position].weight < totalWeight / 2) {
    cumulativeWeight += reference[position].weight
    position++
  }
  if (cumulativeWeight + reference[position].weight > totalWeight / 2) { return reference[position].value }
  let nextPosition = position + 1
  while (reference[nextPosition].weight === 0) {
    nextPosition++
  }
  return (reference[position].value + reference[nextPosition].value) / 2
}

function referenceNumberOfValuesAbove (reference: Readonly<ReferenceEntry[]>, cutoff: number): number {
  let count = 0
  let position = 0
  while (position < reference.length) {
    if (reference[position].value > cutoff) { count++ }
    position++
  }
  return count
}

/**
 * @description Compares every result of the tree with the sorted reference. The counts are tested at every stored value (where duplicates
 * meet the cutoff), halfway to the next value, and below the minimum
 */
function testAgainstReference (tree: Readonly<BinarySearchTree>, reference: Readonly<ReferenceEntry[]>, step: number): void {
  const values: number[] = []
  let position = 0
  while (position < reference.length) {
    values.push(reference[position].value)
    position++
  }
  const isFilled = reference.length > 0
  const totalWeight = referenceTotalWeight(reference)
  assert.strictEqual(tree.size(), reference.length, `Step ${step}: size should be ${reference.length}, encountered ${tree.size()}`)
  assert.strictEqual(tree.totalWeight(), totalWeight, `Step ${step}: total weight should be ${totalWeight}, encountered ${tree.totalWeight()}`)
  assert.strictEqual(tree.orderedSeries().toString(), values.toString(), `Step ${step}: ordered series should be ${values}, encountered ${tree.orderedSeries()}`)
  assert.strictEqual(tree.reliable(), isFilled, `Step ${step}: reliable should be ${isFilled}, encountered ${tree.reliable()}`)
  assert.strictEqual(tree.reliableWeighted(), isFilled && totalWeight > 0, `Step ${step}: reliableWeighted should be ${isFilled && totalWeight > 0}, encountered ${tree.reliableWeighted()}`)
  assert.strictEqual(tree.minimum(), values[0], `Step ${step}: minimum should be ${values[0]}, encountered ${tree.minimum()}`)
  assert.strictEqual(tree.maximum(), values[values.length - 1], `Step ${step}: maximum should be ${values[values.length - 1]}, encountered ${tree.maximum()}`)
  assert.strictEqual(tree.median(), referenceMedian(reference), `Step ${step}: median should be ${referenceMedian(reference)}, encountered ${tree.median()}`)
  assert.strictEqual(tree.weightedMedian(), referenceWeightedMedian(reference), `Step ${step}: weighted median should be ${referenceWeightedMedian(reference)}, encountered ${tree.weightedMedian()}`)
  if (!isFilled) { return }
  assert.strictEqual(tree.numberOfValuesAbove(values[0] - 1), values.length, `Step ${step}: numberOfValuesAbove(${values[0] - 1}) should be ${values.length}, encountered ${tree.numberOfValuesAbove(values[0] - 1)}`)
  position = 0
  while (position < values.length) {
    const cutoffs = [values[position], (position < values.length - 1 ? (values[position] + values[position + 1]) / 2 : values[position] + 1)]
    let cutoffIndex = 0
    while (cutoffIndex < cutoffs.length) {
      const cutoff = cutoffs[cutoffIndex]
      const above = referenceNumberOfValuesAbove(reference, cutoff)
      assert.strictEqual(tree.numberOfValuesAbove(cutoff), above, `Step ${step}: numberOfValuesAbove(${cutoff}) should be ${above}, encountered ${tree.numberOfValuesAbove(cutoff)}`)
      assert.strictEqual(tree.numberOfValuesEqualOrBelow(cutoff), values.length - above, `Step ${step}: numberOfValuesEqualOrBelow(${cutoff}) should be ${values.length - above}, encountered ${tree.numberOfValuesEqualOrBelow(cutoff)}`)
      cutoffIndex++
    }
    assert.strictEqual(tree.valueAtInorderPos(position + 1), values[position], `Step ${step}: valueAtInorderPos(${position + 1}) should be ${values[position]}, encountered ${tree.valueAtInorderPos(position + 1)}`)
    position++
  }
}

function testSize (tree: Readonly<BinarySearchTree>, expectedValue: Readonly<number>) {
  assert.strictEqual(tree.size(), expectedValue, `Expected size should be ${expectedValue}, encountered ${tree.size()}`)
}

function testTotalWeight (tree: Readonly<BinarySearchTree>, expectedValue: Readonly<number>) {
  assert.strictEqual(tree.totalWeight(), expectedValue, `Expected weight should be ${expectedValue}, encountered ${tree.totalWeight()}`)
}

function testNumberOfValuesAbove (tree: Readonly<BinarySearchTree>, cutoff: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(tree.numberOfValuesAbove(cutoff), expectedValue, `Expected numberOfValuesAbove(${cutoff}) to be ${expectedValue}, encountered ${tree.numberOfValuesAbove(cutoff)}`)
}

function testNumberOfValuesEqualOrBelow (tree: Readonly<BinarySearchTree>, cutoff: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(tree.numberOfValuesEqualOrBelow(cutoff), expectedValue, `Expected numberOfValuesEqualOrBelow(${cutoff}) to be ${expectedValue}, encountered ${tree.numberOfValuesEqualOrBelow(cutoff)}`)
}

function testOrderedSeries (tree: Readonly<BinarySearchTree>, expectedValue: Readonly<number[]>) {
  assert.strictEqual(tree.orderedSeries().toString(), expectedValue.toString(), `Expected ordered series to be ${expectedValue}, encountered ${tree.orderedSeries()}`)
}

function testValueAtInorderPos (tree: Readonly<BinarySearchTree>, position: Readonly<number>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(tree.valueAtInorderPos(position), expectedValue, `Expected valueAtInorderPos(${position}) to be ${expectedValue}, encountered ${tree.valueAtInorderPos(position)}`)
}

function testMinimum (tree: Readonly<BinarySearchTree>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(tree.minimum(), expectedValue, `Expected minimum to be ${expectedValue}, encountered ${tree.minimum()}`)
}

function testMaximum (tree: Readonly<BinarySearchTree>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(tree.maximum(), expectedValue, `Expected maximum to be ${expectedValue}, encountered ${tree.maximum()}`)
}

function testMedian (tree: Readonly<BinarySearchTree>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(tree.median(), expectedValue, `Expected median to be ${expectedValue}, encountered ${tree.median()}`)
}

function testWeightedMedian (tree: Readonly<BinarySearchTree>, expectedValue: Readonly<number | undefined>) {
  assert.strictEqual(tree.weightedMedian(), expectedValue, `Expected weighted median to be ${expectedValue}, encountered ${tree.weightedMedian()}`)
}

function testReliable (tree: Readonly<BinarySearchTree>, expectedValue: Readonly<boolean>) {
  assert.strictEqual(tree.reliable(), expectedValue, `Expected reliable to be ${expectedValue}, encountered ${tree.reliable()}`)
}

function testReliableWeighted (tree: Readonly<BinarySearchTree>, expectedValue: Readonly<boolean>) {
  assert.strictEqual(tree.reliableWeighted(), expectedValue, `Expected reliable to be ${expectedValue}, encountered ${tree.reliableWeighted()}`)
}
