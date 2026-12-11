import { MORE_QUESTIONS } from './quizQuestionsMore';

/* Multiple-choice quiz, written from what the lessons teach. The first choice is the right one; the page shuffles them. */
export type QuizItem = [question: string, right: string, wrong1: string, wrong2: string, wrong3: string];
export interface QuizTopic { id: string; name: string; group: 'Algorithms' | 'Full stack'; items: QuizItem[] }

const dsa = (id: string, name: string, items: QuizItem[]): QuizTopic => ({ id, name, group: 'Algorithms', items: [...items, ...MORE_QUESTIONS[id]] });
const stack = (id: string, name: string, items: QuizItem[]): QuizTopic => ({ id, name, group: 'Full stack', items: [...items, ...MORE_QUESTIONS[id]] });

export const QUIZ_TOPICS: QuizTopic[] = [
  dsa('big-o', 'Big O notation', [
    ['What does Big O notation describe?', 'How cost grows as the input grows', 'The exact running time in seconds', 'The number of lines of code', 'The memory speed of the computer'],
    ['What is the cost of reading an array element by index?', 'O(1)', 'O(log n)', 'O(n)', 'O(n²)'],
    ['What is the time complexity of binary search?', 'O(log n)', 'O(1)', 'O(n)', 'O(n log n)'],
    ['Two nested loops over the same input usually cost:', 'O(n²)', 'O(n)', 'O(log n)', 'O(2n)'],
    ['Which grows most slowly on large inputs?', 'O(log n)', 'O(n)', 'O(n log n)', 'O(n²)'],
  ]),
  dsa('recursion', 'Recursion', [
    ['What is recursion?', 'A function that calls itself on a smaller problem', 'A loop that never ends', 'Two functions sharing a variable', 'Sorting data before searching it'],
    ['What is the base case for?', 'Stopping the recursion', 'Starting the first call', 'Speeding up each call', 'Saving the result to disk'],
    ['What keeps track of the pending recursive calls?', 'The call stack', 'A queue', 'A hash table', 'The heap'],
    ['What is factorial(4)?', '24', '10', '16', '12'],
    ['How much space does recursive factorial(n) use?', 'O(n)', 'O(1)', 'O(log n)', 'O(n²)'],
  ]),
  dsa('arrays-basics', 'Arrays', [
    ['How are array elements stored?', 'Next to each other in memory', 'Scattered and linked by pointers', 'In a tree of nodes', 'By the hash of their value'],
    ['What is the index of the first element in a zero-indexed array?', '0', '1', '-1', 'The array length'],
    ['Why is inserting at the front of an array O(n)?', 'Every later element must shift', 'The array must be sorted first', 'Each element is hashed again', 'Indexes are searched one by one'],
    ['What is the cost of accessing arr[i]?', 'O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    ['In an array of length 8, what is the last valid index?', '7', '8', '9', '6'],
  ]),
  dsa('linked-list-basics', 'Linked lists', [
    ['What connects the nodes of a linked list?', 'Pointers (references)', 'Numeric indexes', 'Hash keys', 'A shared array'],
    ['What can a node in a doubly linked list point to?', 'Both the next and previous nodes', 'Only the next node', 'Only the head', 'Every other node'],
    ['In a circular linked list, the last node points to:', 'The first node', 'Nothing', 'Itself only', 'The middle node'],
    ['What is the cost of reaching the k-th element?', 'O(n)', 'O(1)', 'O(log n)', 'O(n²)'],
    ['Which is a natural use for a linked list?', 'A music playlist with next and previous', 'Binary search on sorted data', 'Looking up a value by key in O(1)', 'Always taking the largest item first'],
  ]),
  dsa('stacks', 'Stacks', [
    ['What order does a stack follow?', 'Last in, first out', 'First in, first out', 'Smallest out first', 'Random order'],
    ['Which operation reads the top without removing it?', 'peek', 'pop', 'push', 'shift'],
    ['Push 1, 2, 3, then pop once. What is on top?', '2', '1', '3', 'The stack is empty'],
    ['What do push and pop cost?', 'O(1)', 'O(n)', 'O(log n)', 'O(n²)'],
    ['Which feature is usually built on a stack?', 'Undo in an editor', 'A printer queue', 'Autocomplete', 'A customer service line'],
  ]),
  dsa('queues', 'Queues', [
    ['What order does a queue follow?', 'First in, first out', 'Last in, first out', 'Largest out first', 'Random order'],
    ['Where are new elements added?', 'At the rear', 'At the front', 'In the middle', 'In sorted position'],
    ['Enqueue A, B, C, then dequeue once. Which leaves?', 'A', 'B', 'C', 'None of them'],
    ['What does a deque allow?', 'Adding and removing at both ends', 'Removing only from the middle', 'Keeping items sorted', 'Looking up items by key'],
    ['Which traversal uses a queue?', 'Breadth-first search', 'Depth-first search', 'In-order traversal', 'Binary search'],
  ]),
  dsa('binary-trees', 'Binary trees', [
    ['How many children can a binary tree node have?', 'At most two', 'Exactly two', 'At most three', 'Any number'],
    ['What is the in-order traversal order?', 'Left, node, right', 'Node, left, right', 'Left, right, node', 'Right, left, node'],
    ['In-order traversal of a binary search tree gives:', 'Values in sorted order', 'Values by insertion order', 'Only the leaf values', 'Values level by level'],
    ['What is the space cost of a recursive traversal of height h?', 'O(h)', 'O(1)', 'O(h²)', 'O(2^h)'],
    ['Which is naturally a tree?', 'The browser DOM', 'A printer queue', 'An undo history', 'A list of prices'],
  ]),
  dsa('hash-tables', 'Hash tables', [
    ['What does a hash function do?', 'Turns a key into a table index', 'Sorts the keys', 'Encrypts the values', 'Counts the stored items'],
    ['What is a collision?', 'Two keys mapping to the same index', 'A key stored twice by mistake', 'A table that has run out of keys', 'Two values that are equal'],
    ['What is the load factor?', 'Stored items divided by capacity', 'Capacity divided by collisions', 'The time to hash one key', 'The longest chain length'],
    ['What is the average lookup cost?', 'O(1)', 'O(n)', 'O(log n)', 'O(n log n)'],
    ['How does chaining handle collisions?', 'Keeps a list at that index', 'Overwrites the older entry', 'Rejects the new key', 'Sorts the whole table'],
  ]),
  dsa('merge-sort', 'Merge sort', [
    ['What kind of algorithm is merge sort?', 'Divide and conquer', 'Greedy', 'Backtracking', 'Brute force'],
    ['What is its worst-case time?', 'O(n log n)', 'O(n²)', 'O(n)', 'O(log n)'],
    ['How much extra space does it need?', 'O(n)', 'O(1)', 'O(n²)', 'None at all'],
    ['"Stable" means that:', 'Equal elements keep their original order', 'It never uses recursion', 'It runs at the same speed on any computer', 'It sorts without extra memory'],
    ['Merging [2, 5] and [3, 4] gives:', '[2, 3, 4, 5]', '[2, 5, 3, 4]', '[3, 4, 2, 5]', '[5, 4, 3, 2]'],
  ]),
  dsa('binary-search', 'Binary search', [
    ['What must the array be before binary search?', 'Sorted', 'Free of duplicates', 'Of even length', 'Stored as a linked list'],
    ['Which element is compared with the target at each step?', 'The middle one', 'The first one', 'The last one', 'A random one'],
    ['If the target is larger than the middle value, search:', 'The right half', 'The left half', 'Both halves', 'From the start again'],
    ['When has the target not been found?', 'Left has passed right', 'Left equals zero', 'The middle is even', 'Right equals the length'],
    ['How much space does the iterative version use?', 'O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
  ]),
  dsa('dynamic-programming', 'Dynamic programming', [
    ['What does dynamic programming avoid?', 'Solving the same subproblem again', 'Using any extra memory', 'Breaking problems into parts', 'Using loops'],
    ['Memoization is:', 'Top-down recursion with a cache', 'Bottom-up filling of a table', 'Sorting before solving', 'Choosing the best local option'],
    ['Tabulation is:', 'Building answers from the smallest up', 'Recursing from the largest down', 'Trying every path and undoing', 'Hashing each input once'],
    ['Which two properties suggest using it?', 'Overlapping subproblems and optimal substructure', 'Sorted input and random access', 'Greedy choice and no repeats', 'A tree shape and unique keys'],
    ['What does memoized Fibonacci cost?', 'O(n)', 'O(2^n)', 'O(n²)', 'O(1)'],
  ]),
  dsa('graphs-intro', 'Graphs', [
    ['What is a graph made of?', 'Vertices and edges', 'Rows and columns only', 'Keys and values', 'A root and two children'],
    ['In a directed graph, an edge:', 'Goes one way', 'Goes both ways', 'Has no endpoints', 'Always forms a cycle'],
    ['Which search explores level by level?', 'Breadth-first search', 'Depth-first search', 'Binary search', 'Linear search'],
    ['Which is a common way to store a graph?', 'Adjacency list', 'Call stack', 'Priority queue', 'Trie'],
    ['What is a cycle?', 'A path that ends where it started', 'An edge with no weight', 'A vertex with no edges', 'The longest path'],
  ]),
  dsa('heaps-priority-queues', 'Heaps and priority queues', [
    ['In a max heap, each parent is:', 'At least as large as its children', 'Smaller than its children', 'Equal to its left child', 'Larger than every node at its level'],
    ['Where is the maximum of a max heap?', 'At the root', 'At the last leaf', 'In the left subtree bottom', 'It must be searched for'],
    ['After adding at the end, a new element is:', 'Bubbled up', 'Sorted with merge sort', 'Moved to the root always', 'Left where it is'],
    ['What does peek cost?', 'O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    ['What does heapify do?', 'Turns an array into a heap', 'Deletes the root', 'Sorts in descending order', 'Merges two queues'],
  ]),
  dsa('trie', 'Tries', [
    ['What is a trie designed to store?', 'Strings', 'Graph edges', 'Matrices', 'Floating point numbers'],
    ['Searching for a word of length m costs:', 'O(m)', 'O(1)', 'O(m²)', 'O(number of words)'],
    ['Words with the same prefix:', 'Share the same path', 'Are stored in separate trees', 'Cause a collision', 'Are merged into one word'],
    ['What does startsWith check?', 'Whether any word has that prefix', 'Whether the word is complete', 'The first word added', 'The length of the trie'],
    ['Which feature suits a trie best?', 'Autocomplete', 'Undo', 'Task scheduling', 'Finding the maximum'],
  ]),
  dsa('union-find', 'Union-find', [
    ['What does find return?', 'The set an element belongs to', 'The largest element', 'The size of all sets', 'The shortest path'],
    ['What does union do?', 'Merges two sets', 'Splits one set', 'Sorts a set', 'Deletes an element'],
    ['Path compression:', 'Flattens the tree during find', 'Removes duplicate values', 'Compresses the data on disk', 'Joins the two largest sets'],
    ['Union by rank attaches:', 'The smaller tree under the larger', 'The larger tree under the smaller', 'Trees in alphabetical order', 'Every node to a new root'],
    ['Which algorithm commonly uses union-find?', "Kruskal's spanning tree", 'Merge sort', 'Binary search', 'Huffman coding'],
  ]),
  dsa('backtracking', 'Backtracking', [
    ['What does backtracking do when a path fails?', 'Undoes the choice and tries another', 'Restarts from an empty input', 'Keeps the choice and continues', 'Stops the whole search'],
    ['Which is the usual pattern?', 'Choose, explore, unchoose', 'Divide, sort, merge', 'Push, peek, pop', 'Hash, probe, resize'],
    ['What is pruning?', 'Skipping invalid branches early', 'Deleting the final answer', 'Caching every result', 'Sorting the choices'],
    ['Which is a classic backtracking problem?', 'N-Queens', 'Binary search', 'Merge sort', 'Fractional knapsack'],
    ['How fast does generating all permutations grow?', 'Factorially', 'Linearly', 'Logarithmically', 'It stays constant'],
  ]),
  dsa('greedy-algorithms', 'Greedy algorithms', [
    ['A greedy algorithm picks:', 'The best option right now', 'Every option in turn', 'A random option', 'The option stored in a cache'],
    ['For activity selection, pick the activity that:', 'Finishes earliest', 'Starts latest', 'Lasts longest', 'Was listed first'],
    ['Fractional knapsack chooses items by:', 'Value per unit of weight', 'Weight alone', 'Value alone', 'Order of arrival'],
    ['Greedy can give a wrong answer for:', '0/1 knapsack', 'Fractional knapsack', 'Activity selection', "Kruskal's spanning tree"],
    ['The greedy choice property says:', 'Local best choices can reach the global best', 'Every problem has one answer', 'Subproblems always repeat', 'Choices can always be undone'],
  ]),
  dsa('bit-manipulation', 'Bit manipulation', [
    ['XOR of two bits is 1 when they are:', 'Different', 'Both 1', 'Both 0', 'Equal'],
    ['What is 5 << 1?', '10', '6', '2', '25'],
    ['For positive n, n & (n - 1) == 0 means n is:', 'A power of two', 'Odd', 'Prime', 'A multiple of three'],
    ['How do you set bit i of x?', 'x | (1 << i)', 'x & (1 << i)', 'x >> i', 'x ^ i'],
    ['What does n & (n - 1) do?', 'Clears the lowest set bit', 'Sets the lowest bit', 'Doubles n', 'Reverses the bits'],
  ]),
  stack('mongodb', 'MongoDB', [
    ['What is a collection most like in SQL?', 'A table', 'A row', 'A column', 'A database server'],
    ['What uniquely identifies a document?', 'The _id field', 'Its position', 'The collection name', 'The first field'],
    ['What does an index mainly improve?', 'Query speed', 'Backup size', 'Schema validation', 'Write speed'],
    ['In an aggregation pipeline, which stage joins collections?', '$lookup', '$group', '$unwind', '$match'],
    ['What does a replica set provide?', 'High availability through copies of data', 'Splitting data across shards by key', 'Automatic query rewriting', 'A fixed schema'],
  ]),
  stack('express', 'Express.js', [
    ['What is Express?', 'A web framework for Node.js', 'A NoSQL database', 'A front-end UI library', 'A package manager'],
    ['In /users/:id, where do you read the id?', 'req.params.id', 'req.query.id', 'req.body.id', 'res.id'],
    ['What must middleware call to pass control on?', 'next()', 'res.end()', 'app.listen()', 'return req'],
    ['How is error-handling middleware recognised?', 'It takes four arguments', 'It is named error', 'It is registered first', 'It uses app.get'],
    ['What does app.use() do?', 'Registers middleware', 'Starts the server', 'Handles only GET requests', 'Installs a package'],
  ]),
  stack('node', 'Node.js', [
    ['Which engine runs JavaScript in Node.js?', 'V8', 'SpiderMonkey', 'JVM', 'CLR'],
    ['What lets Node.js handle many tasks without blocking?', 'The event loop', 'One thread per request', 'Synchronous file reads', 'The module system'],
    ['What are the states of a promise?', 'Pending, fulfilled, rejected', 'Open, running, closed', 'Start, wait, stop', 'Queued, sent, received'],
    ['What is backpressure about?', 'A writer being slower than the reader feeding it', 'Too many npm packages', 'A server rejecting passwords', 'Two modules importing each other'],
    ['What is clustering used for?', 'Using several CPU cores', 'Grouping files in folders', 'Joining database tables', 'Compressing responses'],
  ]),
  stack('react', 'React', [
    ['What is JSX?', 'HTML-like syntax inside JavaScript', 'A CSS preprocessor', 'A database query language', 'A testing tool'],
    ['How does a parent pass data to a child?', 'Props', 'Keys', 'Effects', 'Refs only'],
    ['When does an effect with an empty dependency array run?', 'After the first mount', 'After every render', 'Before the first render', 'Never'],
    ['What does Context help you avoid?', 'Prop drilling', 'Using state', 'Writing components', 'Re-rendering of any kind'],
    ['What does useMemo remember?', 'A computed value', 'A DOM event', 'A whole component tree', 'The browser history'],
  ]),
  stack('angular', 'Angular', [
    ['Which syntax is interpolation?', '{{ value }}', '[value]', '(value)', '*value'],
    ['Which syntax is two-way binding?', '[(ngModel)]', '{{ngModel}}', '[ngModel]', '(ngModel)'],
    ['What marks a class as available for dependency injection?', '@Injectable', '@Component', '@Input', '@Output'],
    ['Where does the router display the matched component?', 'router-outlet', 'routerLink', 'ng-content', 'app-root only'],
    ['What starts an Observable from HttpClient?', 'subscribe', 'resolve', 'await alone', 'emit'],
  ]),
];
