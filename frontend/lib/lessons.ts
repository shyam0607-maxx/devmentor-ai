/* Learning order and quick-reference facts for each DSA topic. `module` matches the backend curriculum. */
export interface Lesson { slug: string; module: number; facts: [string, string][] }

export const LESSONS: Lesson[] = [
  { slug: 'big-o', module: 1, facts: [['O(1)', 'Same cost at any size'], ['O(log n)', 'Halves the problem each step'], ['O(n)', 'Touches every item once'], ['O(n²)', 'Compares every pair']] },
  { slug: 'recursion', module: 1, facts: [['Base case', 'Stops the recursion and returns a value'], ['Recursive case', 'Calls itself with a smaller input'], ['Call stack', 'Each call waits for the inner call to finish']] },
  { slug: 'arrays-basics', module: 2, facts: [['Access', 'O(1), direct memory address'], ['Search', 'O(n), linear scan'], ['Insert or delete', 'O(n), items shift'], ['Space', 'O(n), one contiguous block']] },
  { slug: 'linked-list-basics', module: 3, facts: [['Access', 'Array O(1), linked list O(n)'], ['Insert or delete', 'Array O(n), linked list O(1) at a known node'], ['Memory', 'Array contiguous, linked list scattered'], ['Best use', 'Arrays for random access, lists for frequent changes']] },
  { slug: 'stacks', module: 4, facts: [['Push', 'Add to the top, O(1)'], ['Pop', 'Remove and return the top, O(1)'], ['Peek', 'Read the top without removing it, O(1)'], ['Used for', 'Undo and redo, function calls, expression evaluation, browser history']] },
  { slug: 'binary-trees', module: 5, facts: [['In-order', 'Left, node, right. Sorted output for a search tree'], ['Pre-order', 'Node, left, right. Copying a tree'], ['Post-order', 'Left, right, node. Deleting a tree'], ['Level-order', 'Level by level, left to right'], ['Height', 'O(log n) when balanced, O(n) at worst'], ['Self-balancing', 'AVL and red-black trees']] },
  { slug: 'queues', module: 6, facts: [['Enqueue', 'Add at the rear, O(1)'], ['Dequeue', 'Remove from the front, O(1)'], ['Variants', 'Circular, priority and double-ended'], ['Used for', 'CPU scheduling, print and message queues, breadth-first search']] },
  { slug: 'hash-tables', module: 6, facts: [['Good hash function', 'Deterministic, evenly spread, fast'], ['Chaining', 'A list at each bucket'], ['Open addressing', 'Probe for the next empty slot'], ['Load factor', 'Items divided by buckets. Aim for 0.5 to 0.75']] },
  { slug: 'merge-sort', module: 7, facts: [['Phases', 'Divide, sort each half, merge'], ['Time', 'O(n log n) in every case'], ['Stable', 'Yes'], ['In place', 'No, needs O(n) extra space'], ['Best for', 'Linked lists, external sorting, stable sorting']] },
  { slug: 'binary-search', module: 7, facts: [['Requires', 'A sorted array'], ['n = 1,000', 'About 10 steps'], ['n = 1,000,000', 'About 20 steps'], ['n = 1 billion', 'About 30 steps']] },
  { slug: 'dynamic-programming', module: 8, facts: [['Top-down', 'Recursion plus caching'], ['Bottom-up', 'Iteration plus a table'], ['Classics', 'Fibonacci, coin change, knapsack, longest common subsequence, edit distance, matrix chain']] },
  { slug: 'graphs-intro', module: 8, facts: [['Directed', 'Edges point one way'], ['Undirected', 'Edges go both ways'], ['Weighted', 'Edges carry values'], ['Breadth-first', 'Uses a queue, explores level by level'], ['Depth-first', 'Uses a stack, goes deep first']] },
  { slug: 'heaps-priority-queues', module: 9, facts: [['Insert', 'Add at the end, bubble up'], ['Extract', 'Remove the root, sift down'], ['Peek', 'Read the minimum or maximum in O(1)'], ['Heapify', 'Turn an array into a heap']] },
  { slug: 'trie', module: 9, facts: [['Stores', 'Strings, one letter per node'], ['Strength', 'Fast prefix search'], ['Used for', 'Autocomplete'], ['Fan-out', 'Up to 26 children for lowercase English']] },
  { slug: 'union-find', module: 9, facts: [['Find', "Locate a set's representative"], ['Union', 'Merge two sets'], ['Path compression', 'Flattens trees during find'], ['Union by rank', 'Hangs the shorter tree under the taller']] },
  { slug: 'backtracking', module: 10, facts: [['Choose', 'Select a candidate'], ['Explore', 'Recurse on it'], ['Un-choose', 'Undo and try the next'], ['Used for', 'N-queens, Sudoku, permutations']] },
  { slug: 'greedy-algorithms', module: 10, facts: [['Strategy', 'Take the best local choice'], ['Caveat', 'Only optimal when the problem allows it'], ['Used for', 'Activity selection, Huffman coding, fractional knapsack']] },
  { slug: 'bit-manipulation', module: 10, facts: [['Operators', 'AND, OR, XOR'], ['Single bits', 'Set, clear and toggle'], ['Power of two', 'For positive n, n AND (n − 1) equals 0'], ['Also', 'Bit counting and swapping']] },
];
